import { PDFParse } from "pdf-parse";

// Only PDF resumes are parsed for text in this pass. DOC/DOCX upload is
// still accepted and stored, but text extraction (and therefore the
// downstream parser/ATS score) is skipped for them — a follow-up can wire
// in a docx text extractor.
export async function extractResumeText(buffer: Buffer, contentType: string): Promise<string> {
  if (contentType !== "application/pdf") return "";

  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}
