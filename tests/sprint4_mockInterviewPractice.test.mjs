import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isPracticeHistory,
  generatePracticeReply,
  generateQuickReview,
} from "../supabase/functions/interview-practice/practice.ts";

// Sample job posting
const posting = {
  title: "Software Developer",
  requirements: "React and TypeScript",
};

// Sample interview history
const history = [
  {
    question: "What is your React experience?",
    answer: "I built a React application.",
  },
];

// Simulate a successful Gemini response
function completed(data) {
  return Response.json({
    candidates: [{
      finishReason: "STOP",
      content: {
        parts: [{ text: JSON.stringify(data) }],
      },
    }],
  });
}

// Test 1: Valid interview history
test("accepts valid interview history", () => {
  assert.equal(isPracticeHistory([]), true);
  assert.equal(isPracticeHistory(history), true);
});

// Test 2: Invalid interview history
test("rejects invalid interview history", () => {
  assert.equal(isPracticeHistory(null), false);

  assert.equal(
    isPracticeHistory([
      { question: "Question", answer: " " },
    ]),
    false,
  );

  assert.equal(
    isPracticeHistory([
      { question: "Question", answer: "a".repeat(2001) },
    ]),
    false,
  );

  assert.equal(
    isPracticeHistory(Array(4).fill(history[0])),
    false,
  );
});

// Test 3: Opening interview question
test("generates the opening interview question", async () => {
  const question = "What is your React experience?";

  const result = await generatePracticeReply(
    posting,
    [],
    "key",
    "model",
    async () => completed({ question }),
  );

  assert.deepEqual(result, {
    question,
    feedback: null,
  });
});

// Test 4: Final interview feedback
test("generates final feedback after three answers", async () => {
  const fullHistory = [
    ...history,
    {
      question: "How do you test code?",
      answer: "I write unit tests.",
    },
    {
      question: "How do you collaborate?",
      answer: "I use code reviews.",
    },
  ];

  const feedback = {
    strength: "Mentions code reviews.",
    improvement: "Provide a specific example.",
    example: "Describe [situation], [action], and [result].",
  };

  const result = await generatePracticeReply(
    posting,
    fullHistory,
    "key",
    "model",
    async () => completed(feedback),
  );

  assert.deepEqual(result, {
    question: null,
    feedback,
  });
});

// Test 5: Repeated interview questions
test("rejects repeated interview questions", async () => {
  await assert.rejects(
    generatePracticeReply(
      posting,
      history,
      "key",
      "model",
      async () => completed({
        question: history[0].question,
      }),
    ),
    /Repeated interview question/,
  );
});

// Test 6: AI provider failure
test("handles AI provider failure", async () => {
  await assert.rejects(
    generatePracticeReply(
      posting,
      [],
      "key",
      "model",
      async () => new Response(null, { status: 503 }),
    ),
    /Interview provider returned HTTP 503/,
  );
});

// Sample Quick Review questions
const questions = Array.from({ length: 5 }, (_, i) => ({
  question: `Practice question ${i + 1}`,
  answer: `Sample answer ${i + 1}`,
}));

// Test 7: Valid Quick Review
test("generates five Quick Review questions", async () => {
  const result = await generateQuickReview(
    posting,
    "key",
    "model",
    async () => completed({ questions }),
  );

  assert.deepEqual(result, questions);
});

// Test 8: Invalid Quick Review responses
test("rejects invalid Quick Review responses", async () => {
  const invalidResponses = [
    questions.slice(0, 4),
    Array(5).fill(questions[0]),
    [
      { ...questions[0], answer: " " },
      ...questions.slice(1),
    ],
  ];

  for (const invalid of invalidResponses) {
    await assert.rejects(
      generateQuickReview(
        posting,
        "key",
        "model",
        async () => completed({ questions: invalid }),
      ),
      /Invalid quick review response/,
    );
  }
});
