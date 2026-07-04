import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();

const parseEnvFile = (filePath) => {
  if (!existsSync(filePath)) return {};

  return Object.fromEntries(
    readFileSync(filePath, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, "")];
      })
  );
};

const hasValue = (env, key) => Boolean(env[key] && !env[key].includes("replace-with") && !env[key].includes("your_"));

const clientEnv = parseEnvFile(join(root, "client", ".env"));

console.log("Environment setup check");
console.log("=======================");
console.log("Server: .NET API uses PORT=5001 by default.");
console.log(`Client API URL: ${hasValue(clientEnv, "VITE_API_URL") ? clientEnv.VITE_API_URL : "http://localhost:5001/api (default)"}`);

if (!existsSync(join(root, "client", ".env"))) {
  console.log("client/.env file not found. This is fine for local preview because Vite defaults to http://localhost:5001/api.");
}
