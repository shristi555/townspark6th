async function writeToFile(filePath: string, content: string) {
  await Bun.write(filePath, content);

  const result = Bun.spawnSync(["bunx", "oxfmt", filePath]);
  if (result.exitCode !== 0) {
    console.error("Error formatting file:", result.stderr.toString());
    return;
  }

  console.log(`Saved and formatted ${filePath}`);
}

export const FileWriter = {
  writeToFile,
};
