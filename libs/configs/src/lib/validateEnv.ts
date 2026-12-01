export function validateEnv<T extends object>(
  env: T,
  requiredVars: Array<keyof T>,
): void {
  const missing = requiredVars.filter((key) => {
    const v = env[key];
    return typeof v !== 'string' || !v.trim();
  });

  if (missing.length > 0) {
    console.error(`Missing environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}
