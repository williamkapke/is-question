import ollama from 'ollama';

/**
 * Determines if text contains a genuine question that expects an answer
 * @param {string} text - The text to analyze
 * @param {string} model - The Ollama model to use (default: qwen2.5-coder:7b)
 * @returns {Promise<boolean>} - Whether the text contains a real question
 */
async function isQuestion(text, model = 'qwen2.5-coder:7b') {
  try {
    const prompt = `Analyze if this text contains a question that expects an answer.
Text: "${text}"

Rules:
1. "WTF are you doing?" IS a real question - it asks for an explanation
2. "What are you thinking?" IS a real question - even if frustrated
3. "WTF are you doing? Undo that" is NOT - the command shows no answer is expected
4. "Really? Fix this now" is NOT - the command shows it's rhetorical
5. Pure exclamations like "WTF?" or "Really?" without context are NOT real questions

A question expects an answer if:
- It asks for information, explanation, or clarification
- It's not immediately followed by a command that shows no answer is expected
- It's not just an exclamation or expression of disbelief

Answer with one word only - yes or no:`;

    const response = await ollama.generate({
      model: model,
      prompt: prompt,
      stream: false,
      keep_alive: "5m",  // Keep model loaded for 5 minutes
      options: {
        temperature: 0,    // Deterministic output
        num_predict: 10,   // Only need one word
        num_ctx: 1024,     // Handle longer texts
        seed: 42           // Consistent results
      }
    });

    // Extract yes/no from response
    const result = response.response.trim().toLowerCase();
    
    // Check start of response first (most reliable)
    if (result.startsWith('yes')) return true;
    if (result.startsWith('no')) return false;
    
    // Fallback: check anywhere in response
    if (result.includes('yes')) return true;
    if (result.includes('no')) return false;
    
    // Default to false if unclear
    return false;
  } catch (error) {
    console.error('Error:', error.message);
    return false;
  }
}

export { isQuestion };
export default isQuestion;