/**
 * Tests of the shapes a secret takes (spec §2, rule 7). Every token is built from parts, so no secret-shaped string sits
 * in the repo for a scanner to flag.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { redacted, secretsIn, SHAPES } from "../../../../src/parts/issues/domain/secrets.ts";

const join = (...parts: string[]): string => parts.join("");

test("each shape in the list is found, and named", () => {
  const found = (text: string): string[] => secretsIn(`see ${text} here`);
  assert.deepEqual(found(join("-----BEGIN RSA ", "PRIVATE KEY-----")), ["a private key"]);
  assert.deepEqual(found(join("-----BEGIN ", "PRIVATE KEY-----")), ["a private key"]);
  assert.deepEqual(found(join("-----BEGIN PGP ", "PRIVATE KEY BLOCK-----")), ["a private key"]);
  assert.deepEqual(found(join("ghp", "_", "A1".repeat(18))), ["a GitHub token"]);
  assert.deepEqual(found(join("gho", "_", "b".repeat(40))), ["a GitHub token"]);
  assert.deepEqual(found(join("github_pat", "_", "11AB_".repeat(5))), ["a GitHub token"]);
  assert.deepEqual(found(join("xox", "b-", "1234-abcd")), ["a Slack token"]);
  assert.deepEqual(found(join("AKIA", "IOSFODNN7EXAMPLE")), ["an AWS access key"]);
  assert.deepEqual(found(join("rk", "_test_", "abc")), ["a Stripe key"]);
  assert.deepEqual(found(join("sk", "-ant-", "api03", "x".repeat(20))), ["an OpenAI or Anthropic key"]);
  assert.deepEqual(found(join("sk", "-proj-", "abcdefghij", "1234567890")), ["an OpenAI or Anthropic key"]);
  assert.deepEqual(found(join("eyJ", "hbGciOiJIUzI1NiJ9", ".", "eyJzdWIiOiIxIn0", ".", "sig_nature")), [
    "a JSON web token",
  ]);
  assert.equal(SHAPES.length, 8);
});

test("a card number is 13 to 19 digits, spaces or dashes allowed between, passing the Luhn check", () => {
  assert.deepEqual(secretsIn("card 4111 1111 1111 1111."), ["a card number"]);
  assert.deepEqual(secretsIn("card 4111-1111-1111-1111"), ["a card number"]);
  assert.deepEqual(secretsIn("amex 378282246310005"), ["a card number"]);
  assert.deepEqual(secretsIn("card 4111 1111 1111 1112"), [], "fails the Luhn check");
  assert.deepEqual(secretsIn("id 411111111111"), [], "12 digits are too few");
  assert.deepEqual(secretsIn("id 41111111111111111111"), [], "20 digits are too many, and no part of them counts");
});

test("a card number is found beside other numbers: an expiry or code after it, a date before, wide spacing", () => {
  assert.deepEqual(secretsIn("card 4111 1111 1111 1111 12/27"), ["a card number"]);
  assert.deepEqual(secretsIn("4111111111111111 123"), ["a card number"]);
  assert.deepEqual(secretsIn("charged 2026-12-03 4111 1111 1111 1111"), ["a card number"]);
  assert.deepEqual(secretsIn("4111  1111  1111  1111"), ["a card number"]);
});

test("a token may follow an underscore, but not a letter or digit", () => {
  assert.deepEqual(secretsIn(join("MY_KEY_", "AKIA", "IOSFODNN7EXAMPLE")), ["an AWS access key"]);
  assert.deepEqual(secretsIn(join("my_token_is_", "ghp_", "d".repeat(36))), ["a GitHub token"]);
  assert.deepEqual(secretsIn(join("xAKIA", "IOSFODNN7EXAMPLE")), []);
});

test("redacted blanks every secret and keeps the rest of the text", () => {
  const token = join("ghp", "_", "e".repeat(36));
  assert.equal(redacted(`use ${token} and 4111 1111 1111 1111 12/27.`), "use [secret] and [secret] 12/27.");
  assert.equal(redacted("nothing here 2026-12-03"), "nothing here 2026-12-03");
});

test("dates are never part of a card number, and sk- with no digit after it is a word, not a key", () => {
  assert.deepEqual(secretsIn("between 2026-12-01 2026-12-03"), []);
  assert.deepEqual(secretsIn("due 2026-12-01, 2026-12-15 and 2027-01-31 2027-02-28"), []);
  assert.deepEqual(secretsIn("use sk-learn-preprocessing-pipelines-now"), []);
  assert.deepEqual(secretsIn("1234 2026-12-03 5678 9012 3456"), [], "a date splits the run rather than joining it");
});

test("text that names a format, short tokens and ordinary words hold no secret", () => {
  const prose = join(
    "Stripe keys start with `sk",
    "_live_` and Slack's with `xox",
    "b-`; a ",
    "ghp",
    "_ token is 36 long.",
  );
  assert.deepEqual(secretsIn(prose), []);
  assert.deepEqual(secretsIn(join("sk", "-short")), []);
  assert.deepEqual(secretsIn("ask-a-question-about-tokens"), []);
  assert.deepEqual(secretsIn("Issue #1238, PR 2026-12-03, version 0.2.0"), []);
});

test("each kind is named once, whatever how often it appears", () => {
  const token = join("ghp", "_", "c".repeat(36));
  assert.deepEqual(secretsIn(`${token} ${token} 4111111111111111`), ["a GitHub token", "a card number"]);
});
