#!/usr/bin/env node
import isQuestion from '../index.js';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

// Parse command-line arguments
const args = process.argv.slice(2);
const enableLogging = args.includes('-log');

// Get model from command-line arguments
let modelName = 'qwen2.5-coder:7b'; // default
const modelIndex = args.findIndex(arg => arg === '--model' || arg === '-m');
if (modelIndex !== -1 && args[modelIndex + 1]) {
  modelName = args[modelIndex + 1];
}

// Tools that are safe to use when answering questions (read-only operations)
const SAFE_TOOLS = new Set([
  'Read',
  'Grep', 
  'Glob',
  'LS',
  'WebFetch',
  'WebSearch',
  'ListMcpResourcesTool',
  'ReadMcpResourceTool',
  'TodoRead'  // Reading todos is safe
]);

// Get session state file path
function getSessionPath(session_id) {
  const dir = path.join(os.homedir(), '.claude', 'MadameClaude');
  return path.join(dir, `${session_id}.json`);
}

// Get log file path
function getLogPath(session_id) {
  const dir = path.join(os.homedir(), '.claude', 'MadameClaude');
  return path.join(dir, `${session_id}.jsonl`);
}

// Ensure state directory exists
async function ensureStateDir() {
  const dir = path.join(os.homedir(), '.claude', 'MadameClaude');
  await fs.mkdir(dir, { recursive: true });
}

// Write to JSONL log file
async function writeLog(session_id, entry) {
  if (!enableLogging) return;
  
  try {
    await ensureStateDir();
    const logPath = getLogPath(session_id);
    const logEntry = {
      timestamp: new Date().toISOString(),
      ...entry
    };
    await fs.appendFile(logPath, JSON.stringify(logEntry) + '\n');
  } catch (error) {
    // Silently fail logging
  }
}

// Load session state
async function loadSessionState(session_id) {
  try {
    const statePath = getSessionPath(session_id);
    const data = await fs.readFile(statePath, 'utf-8');
    return JSON.parse(data);
  } catch {
    return { session_id, hasQuestion: false, questionText: null };
  }
}

// Save session state
async function saveSessionState(session_id, state) {
  await ensureStateDir();
  const statePath = getSessionPath(session_id);
  await fs.writeFile(statePath, JSON.stringify(state, null, 2));
}

// Delete session state
async function deleteSessionState(session_id) {
  try {
    const statePath = getSessionPath(session_id);
    await fs.unlink(statePath);
  } catch {
    // Ignore if file doesn't exist
  }
}

// Main hook handler
async function handleHook() {
  let session_id = 'unknown';
  
  try {
    // Read JSON from stdin
    let input = '';
    for await (const chunk of process.stdin) {
      input += chunk;
    }

    const hookData = JSON.parse(input);
    session_id = hookData.session_id || 'unknown';
    const { hook_event_name } = hookData;

    // Log incoming hook
    await writeLog(session_id, {
      event: 'hook_received',
      hook_event_name,
      hookData
    });

    // Handle different hook types
    switch (hook_event_name) {
      case 'UserPromptSubmit': {
        const prompt = hookData.prompt;
        let hasQuestion;
        let detectionMethod = 'ai';
        
        // Check for explicit directives
        if (prompt.startsWith('COMMAND:')) {
          hasQuestion = false;
          detectionMethod = 'explicit_command';
        } else if (prompt.startsWith('QUESTION:')) {
          hasQuestion = true;
          detectionMethod = 'explicit_question';
        } else {
          hasQuestion = await isQuestion(prompt, modelName);
        }

        await writeLog(session_id, {
          event: 'question_detection',
          prompt,
          hasQuestion,
          detectionMethod,
          model: modelName
        });

        // Save state
        const state = {
          session_id,
          hasQuestion,
          questionText: hasQuestion ? prompt : null,
          timestamp: new Date().toISOString()
        };
        await saveSessionState(session_id, state);

        // If it's a question, add context to prevent actions
        if (hasQuestion) {
          const response = {
            hookSpecificOutput: {
              additionalContext: "USER ASKED A QUESTION: You must answer it before doing anything else. DO NOT use tools. DO NOT perform actions. ONLY provide the answer."
            }
          };
          
          await writeLog(session_id, {
            event: 'response',
            response,
            action: 'adding_context'
          });
          
          console.log(JSON.stringify(response));
        } else {
          await writeLog(session_id, {
            event: 'response',
            response: {},
            action: 'no_context_needed'
          });
          
          // No additional context needed
          console.log('{}');
        }
        break;
      }

      case 'PreToolUse': {
        // Load session state to check if user asked a question
        const state = await loadSessionState(session_id);
        const toolName = hookData.tool_name;
        
        await writeLog(session_id, {
          event: 'pretooluse_check',
          state,
          tool: toolName
        });

        // Check if tool should be blocked
        if (state.hasQuestion && !SAFE_TOOLS.has(toolName)) {
          // Block non-safe tool use with exit(2)
          const safeToolsList = Array.from(SAFE_TOOLS).join(', ');
          const response = {
            error: `THE USER ASKED A QUESTION. You must answer the question before performing any actions. You may use these tools to help answer: ${safeToolsList}. To override if this was a command, press ↑ and resubmit your prompt starting with "COMMAND:"`
          };
          
          await writeLog(session_id, {
            event: 'blocking_tool',
            response,
            tool: toolName,
            reason: 'question_pending_unsafe_tool',
            exit_code: 2
          });
          
          // Write to stderr for exit code 2
          console.error(JSON.stringify(response));
          process.exit(2);  // Exit code 2 blocks the tool use
        } else {
          const reason = state.hasQuestion ? 'safe_tool_allowed' : 'no_question_pending';
          
          await writeLog(session_id, {
            event: 'allowing_tool',
            tool: toolName,
            reason
          });
          
          // Allow tool use
          console.log('{}');
        }
        break;
      }

      case 'Stop':
      case 'SessionStart': {
        await writeLog(session_id, {
          event: 'session_cleanup',
          hook_event_name
        });
        
        // Clean up session state
        await deleteSessionState(session_id);
        console.log('{}');
        break;
      }

      default: {
        await writeLog(session_id, {
          event: 'passthrough',
          hook_event_name
        });
        
        // For other hook types, just pass through
        console.log('{}');
      }
    }
  } catch (error) {
    await writeLog(session_id, {
      event: 'error',
      error: error.message,
      stack: error.stack
    });
    
    // Return error in hook format
    console.log(JSON.stringify({
      error: `Hook handler error: ${error.message}`
    }));
    process.exit(1);
  }
}

// Run the hook handler
handleHook().catch(error => {
  console.error(JSON.stringify({
    error: `Fatal error: ${error.message}`
  }));
  process.exit(1);
});