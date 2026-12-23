// Next.js runs this once when the server starts.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { logSetupProblems } = await import("@/composition/setup-status");
  logSetupProblems();
}
