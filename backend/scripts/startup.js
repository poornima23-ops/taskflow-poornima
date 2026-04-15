import { spawn } from "node:child_process";

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", shell: true });
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(" ")} exited with ${code}`));
      }
    });
  });
}

async function main() {
  await run("npm", ["run", "migrate:up"]);
  await run("npm", ["run", "seed"]);
  await run("node", ["src/server.js"]);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

