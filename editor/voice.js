export async function previewVoices(rows) {
  const response = await fetch("/voice", {
    method: "POST",
    body: JSON.stringify(rows),
  });
  if (!response.ok) throw Error("Yerel ses servisine ulaşılamadı.");
  return response.json();
}
