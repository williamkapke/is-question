# is-question

> Detect if text contains a genuine question that expects an answer using AI

A Node.js module and CLI tool that uses Ollama AI models to intelligently determine whether text contains a real question that expects an answer, distinguishing from rhetorical questions, exclamations, and statements.

## Features

- **Smart Detection**: Understands context to differentiate genuine questions from rhetorical ones
- **CLI Tool**: Simple command-line interface for quick text analysis  
- **Module API**: Import and use in your Node.js applications
- **Customizable**: Choose different Ollama models for analysis
- **Fast**: ~150ms average response time with cached models

## Prerequisites

- Node.js >= 18.0.0
- [Ollama](https://ollama.ai/) installed and running
- An Ollama model (default: `qwen2.5-coder:7b`)

## Installation

### Global CLI Tool
```bash
npm install -g is-question
```

### As a Module
```bash
npm install is-question
```

## Usage

### CLI

```bash
# Basic usage
is-question "What time is it?"
# Output: true

is-question "This is a statement."
# Output: false

# With verbose output
is-question -v "Can you help me?"
# Output:
# Analyzing: "Can you help me?"
# Model: qwen2.5-coder:7b
# Time: 145ms
# true

# Use a different model
is-question -m llama2 "Is this working?"
```

#### CLI Options

- `-h, --help` - Show help message
- `-m, --model MODEL` - Specify Ollama model (default: qwen2.5-coder:7b)
- `-v, --verbose` - Show detailed analysis with timing

### Module API

```javascript
import isQuestion from 'is-question';

// Basic usage
const result = await isQuestion("What's your name?");
console.log(result); // true

// With custom model
const result = await isQuestion("Really? Fix this now", "llama2");
console.log(result); // false
```

## Key Distinctions

The tool intelligently distinguishes between:

### ✅ Real Questions (returns true)
- `"WTF are you doing?"` - Asks for explanation
- `"What are you thinking?"` - Seeks information
- `"Can you explain this?"` - Requests clarification

### ❌ Not Real Questions (returns false)
- `"WTF are you doing? Undo that"` - Rhetorical with command
- `"Really? Fix this now"` - Command disguised as question
- `"WTF?"` - Pure exclamation
- `"The code works perfectly"` - Statement

## API

### `isQuestion(text, model)`

Determines if text contains a genuine question that expects an answer.

#### Parameters
- `text` (string) - The text to analyze
- `model` (string, optional) - Ollama model to use (default: 'qwen2.5-coder:7b')

#### Returns
- `Promise<boolean>` - Whether the text contains a real question

## Performance

- 100% accuracy on genuine questions
- 78% overall accuracy on nuanced cases  
- ~150ms average response time (with model cached)

## License

MIT © William Kapke

## Contributing

Issues and pull requests are welcome at [github.com/williamkapke/is-question](https://github.com/williamkapke/is-question)