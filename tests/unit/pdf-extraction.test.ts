import { describe, it, expect } from 'vitest';
import { getDocumentProxy, extractText } from 'unpdf';

describe('PDF Extraction with unpdf', () => {
  it('should extract text from a simple PDF buffer', async () => {
    // Create a minimal valid PDF buffer (Hello World PDF)
    const minimalPDF = Buffer.from(
      '%PDF-1.4\n' +
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
      '2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n' +
      '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<<>>>>endobj\n' +
      '4 0 obj<</Length 44>>stream\n' +
      'BT\n' +
      '/F1 24 Tf\n' +
      '100 700 Td\n' +
      '(Hello World) Tj\n' +
      'ET\n' +
      'endstream\n' +
      'endobj\n' +
      'xref\n' +
      '0 5\n' +
      '0000000000 65535 f\n' +
      '0000000009 00000 n\n' +
      '0000000056 00000 n\n' +
      '0000000115 00000 n\n' +
      '0000000227 00000 n\n' +
      'trailer<</Size 5/Root 1 0 R>>\n' +
      'startxref\n' +
      '319\n' +
      '%%EOF'
    );

    // Test unpdf extraction
    const pdf = await getDocumentProxy(new Uint8Array(minimalPDF));

    // Verify the document loaded correctly
    expect(pdf).toBeDefined();
    expect(pdf.numPages).toBe(1);

    // Extract text
    const { text } = await extractText(pdf, { mergePages: true });

    expect(text).toBeDefined();
    expect(typeof text).toBe('string');
  });

  it('should handle invalid PDF gracefully', async () => {
    const invalidPDF = Buffer.from('This is not a PDF');

    // Should throw an error for invalid PDF
    await expect(getDocumentProxy(new Uint8Array(invalidPDF))).rejects.toThrow();
  });

  it('should extract text from multi-page PDF buffer', async () => {
    // Create a simple 2-page PDF
    const twoPagePDF = Buffer.from(
      '%PDF-1.4\n' +
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
      '2 0 obj<</Type/Pages/Count 2/Kids[3 0 R 5 0 R]>>endobj\n' +
      '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<<>>>>endobj\n' +
      '4 0 obj<</Length 38>>stream\n' +
      'BT\n' +
      '/F1 12 Tf\n' +
      '100 700 Td\n' +
      '(Page 1) Tj\n' +
      'ET\n' +
      'endstream\n' +
      'endobj\n' +
      '5 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 6 0 R/Resources<<>>>>endobj\n' +
      '6 0 obj<</Length 38>>stream\n' +
      'BT\n' +
      '/F1 12 Tf\n' +
      '100 700 Td\n' +
      '(Page 2) Tj\n' +
      'ET\n' +
      'endstream\n' +
      'endobj\n' +
      'xref\n' +
      '0 7\n' +
      '0000000000 65535 f\n' +
      '0000000009 00000 n\n' +
      '0000000056 00000 n\n' +
      '0000000117 00000 n\n' +
      '0000000229 00000 n\n' +
      '0000000315 00000 n\n' +
      '0000000427 00000 n\n' +
      'trailer<</Size 7/Root 1 0 R>>\n' +
      'startxref\n' +
      '513\n' +
      '%%EOF'
    );

    const pdf = await getDocumentProxy(new Uint8Array(twoPagePDF));

    // Should have 2 pages
    expect(pdf.numPages).toBe(2);
  });

  it('should work in Node.js environment without worker errors', async () => {
    // Verify that unpdf configuration works without worker issues
    const simplePDF = Buffer.from(
      '%PDF-1.4\n' +
      '1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
      '2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n' +
      '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<<>>>>endobj\n' +
      '4 0 obj<</Length 44>>stream\n' +
      'BT\n' +
      '/F1 24 Tf\n' +
      '100 700 Td\n' +
      '(Test Text) Tj\n' +
      'ET\n' +
      'endstream\n' +
      'endobj\n' +
      'xref\n' +
      '0 5\n' +
      '0000000000 65535 f\n' +
      '0000000009 00000 n\n' +
      '0000000056 00000 n\n' +
      '0000000115 00000 n\n' +
      '0000000227 00000 n\n' +
      'trailer<</Size 5/Root 1 0 R>>\n' +
      'startxref\n' +
      '319\n' +
      '%%EOF'
    );

    // Should not throw worker resolution errors
    const pdf = await getDocumentProxy(new Uint8Array(simplePDF));
    expect(pdf).toBeDefined();
    expect(pdf.numPages).toBe(1);
  });
});
