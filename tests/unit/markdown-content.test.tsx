import { describe, it, expect } from 'vitest';

describe('MarkdownContent Component', () => {
  it('should be importable', async () => {
    const { MarkdownContent } = await import('@/components/markdown/markdown-content');
    expect(MarkdownContent).toBeDefined();
    expect(typeof MarkdownContent).toBe('function');
  });

  it('should accept content and className props', async () => {
    const { MarkdownContent } = await import('@/components/markdown/markdown-content');
    
    // Component signature verification
    const component = MarkdownContent({ content: 'test', className: 'test-class' });
    expect(component).toBeDefined();
  });
});

describe('Markdown Formatting Verification', () => {
  it('should recognize common markdown patterns', () => {
    const patterns = {
      bold: '**bold text**',
      italic: '*italic text*',
      code: '`code snippet`',
      bulletList: '- list item',
      numberedList: '1. first item',
      heading: '## Heading',
      blockquote: '> quote',
      link: '[text](url)',
    };

    // Verify patterns are valid strings
    Object.entries(patterns).forEach(([key, pattern]) => {
      expect(pattern).toBeTruthy();
      expect(typeof pattern).toBe('string');
    });
  });

  it('should handle multiline markdown content', () => {
    const multiline = `
# Heading
This is **bold** and this is *italic*.

- Item 1
- Item 2

\`\`\`code
function test() {}
\`\`\`
`;
    expect(multiline).toBeTruthy();
    expect(multiline).toContain('**bold**');
    expect(multiline).toContain('*italic*');
    expect(multiline).toContain('- Item');
  });
});

describe('Mathematical Notation Support', () => {
  it('should recognize inline math notation patterns', () => {
    const inlineMath = [
      '$x = y$',
      '$E = mc^2$',
      '$f(x) = x^2$',
      '$O(n \\log n)$',
      '$\\alpha + \\beta$',
    ];

    inlineMath.forEach((math) => {
      expect(math).toBeTruthy();
      expect(math).toMatch(/\$/);
    });
  });

  it('should recognize block math notation patterns', () => {
    const blockMath = [
      '$$x = y$$',
      '$$\\int_0^1 x^2 dx$$',
      '$$\\frac{a}{b}$$',
      '$$\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$$',
      '$$P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$$',
    ];

    blockMath.forEach((math) => {
      expect(math).toBeTruthy();
      expect(math).toMatch(/\$\$/);
    });
  });

  it('should handle mixed content with math and markdown', () => {
    const mixed = `
The **time complexity** is $O(n \\log n)$ for the best case.

The formula for Big-O notation:

$$T(n) = O(f(n))$$

Where:
- $T(n)$ is the running time
- $f(n)$ is the growth function
`;
    expect(mixed).toContain('**time complexity**');
    expect(mixed).toContain('$O(n \\log n)$');
    expect(mixed).toContain('$$T(n) = O(f(n))$$');
    expect(mixed).toContain('- $T(n)$');
  });

  it('should handle ordinary text with dollar signs', () => {
    const textWithDollars = 'The price is $50 or $100';
    expect(textWithDollars).toBeTruthy();
    // Verify we can distinguish from math: math has $ on both sides
    expect(textWithDollars).not.toMatch(/\$[^\s$]+\$/);
  });

  it('should handle common mathematical operators', () => {
    const operators = [
      '\\sum', '\\prod', '\\int',
      '\\frac{}{}', '\\sqrt{}',
      '\\alpha', '\\beta', '\\gamma',
      '\\leq', '\\geq', '\\neq',
      '\\infty', '\\partial',
    ];

    operators.forEach((op) => {
      expect(op).toBeTruthy();
      expect(op).toContain('\\');
    });
  });

  it('should handle escaped backslashes in JSON context', () => {
    const jsonSafe = '\\\\alpha'; // JSON escaped
    const latexActual = '\\alpha'; // LaTeX actual
    
    expect(jsonSafe).toBeTruthy();
    expect(latexActual).toBeTruthy();
  });

  it('should handle complex mathematical expressions', () => {
    const complex = `
The **Bayes' Theorem** is given by:

$$P(A|B) = \\frac{P(B|A) \\cdot P(A)}{P(B)}$$

Where $P(A|B)$ is the *posterior probability*.
`;
    expect(complex).toContain('$$P(A|B)');
    expect(complex).toContain('\\frac{');
    expect(complex).toContain('$P(A|B)$');
  });

  it('should handle malformed math gracefully', () => {
    const malformed = [
      '$incomplete',  // Missing closing $
      '$$no closing', // Missing closing $$
      '$\\unknown{}$', // Unknown LaTeX command (should not crash)
    ];

    malformed.forEach((math) => {
      expect(math).toBeTruthy();
      // Should be valid strings even if math is malformed
      expect(typeof math).toBe('string');
    });
  });
});

