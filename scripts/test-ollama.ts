import { extractWithOllama, warmModel, detectOllamaModel } from "../src/lib/ollama";

async function test() {
  console.log("Detecting Ollama model...");
  const model = await detectOllamaModel();
  console.log("Detected model:", model);

  console.log("Warming model...");
  const warmRes = await warmModel();
  console.log("Warm model result:", warmRes);

  console.log("Extracting test sentence...");
  try {
    const res = await extractWithOllama("કાલે મનોજભાઈને 25 box મોકલવાના છે, ₹12,500 payment pending છે.");
    console.log("SUCCESS! Ollama output:\n", JSON.stringify(res, null, 2));
  } catch (err) {
    console.error("ERROR extracting with Ollama:\n", err);
  }
}

test();
