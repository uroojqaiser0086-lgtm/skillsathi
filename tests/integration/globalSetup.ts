import { startStack, stopStack } from "../stack/stack";

export async function setup() {
  await startStack();
}
export async function teardown() {
  await stopStack();
}
