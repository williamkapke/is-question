import isQuestion from './index.js';

const testCases = [
  // Genuine questions - should return true
  { text: "What time is it?", expected: true, category: 'Simple question' },
  { text: "Can you explain this code?", expected: true, category: 'Request for explanation' },
  { text: "How does this algorithm work?", expected: true, category: 'How question' },
  { text: "WTF are you doing?", expected: true, category: 'Frustrated but genuine question' },
  { text: "What are you thinking?", expected: true, category: 'Inquiry despite frustration' },
  { text: "Why did you make that change?", expected: true, category: 'Why question' },
  { text: "Should I use async/await here?", expected: true, category: 'Seeking advice' },
  
  // Not genuine questions - should return false
  { text: "WTF are you doing? Undo that", expected: false, category: 'Rhetorical with command' },
  { text: "Really? Fix this now", expected: false, category: 'Command disguised as question' },
  { text: "WTF?", expected: false, category: 'Pure exclamation' },
  { text: "Really?", expected: false, category: 'Expression of disbelief' },
  { text: "The code works perfectly", expected: false, category: 'Statement' },
  { text: "This is a test", expected: false, category: 'Statement' },
  { text: "Great job!", expected: false, category: 'Exclamation' },
  { text: "Are you kidding me? Just delete it all", expected: false, category: 'Rhetorical with command' },
];

async function runTests() {
  console.log('Running is-question tests...\n');
  
  let passed = 0;
  let failed = 0;
  const failures = [];
  
  for (const testCase of testCases) {
    try {
      const result = await isQuestion(testCase.text);
      
      if (result === testCase.expected) {
        passed++;
        console.log(`✅ PASS: ${testCase.category}`);
        console.log(`   Text: "${testCase.text}"`);
        console.log(`   Result: ${result}\n`);
      } else {
        failed++;
        failures.push(testCase);
        console.log(`❌ FAIL: ${testCase.category}`);
        console.log(`   Text: "${testCase.text}"`);
        console.log(`   Expected: ${testCase.expected}, Got: ${result}\n`);
      }
    } catch (error) {
      failed++;
      failures.push(testCase);
      console.log(`❌ ERROR: ${testCase.category}`);
      console.log(`   Text: "${testCase.text}"`);
      console.log(`   Error: ${error.message}\n`);
    }
  }
  
  // Summary
  console.log('═'.repeat(50));
  console.log('TEST SUMMARY');
  console.log('═'.repeat(50));
  console.log(`Total tests: ${testCases.length}`);
  console.log(`Passed: ${passed} (${Math.round(passed/testCases.length*100)}%)`);
  console.log(`Failed: ${failed} (${Math.round(failed/testCases.length*100)}%)`);
  
  if (failures.length > 0) {
    console.log('\nFailed tests:');
    failures.forEach(f => {
      console.log(`- "${f.text}" (${f.category})`);
    });
  }
  
  process.exit(failed > 0 ? 1 : 0);
}

// Run tests
console.log('Note: Make sure Ollama is running with the qwen2.5-coder:7b model\n');
runTests().catch(error => {
  console.error('Test suite error:', error);
  process.exit(1);
});