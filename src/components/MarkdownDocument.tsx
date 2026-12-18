import ReactMarkdown, { type Components } from 'react-markdown';

import { Box, Divider, Link, Typography } from '@mui/material';

const components: Components = {
  h1: ({ children }) => (
    <Typography variant="h1" sx={{ mb: 2 }}>
      {children}
    </Typography>
  ),
  h2: ({ children }) => (
    <Typography variant="h2" sx={{ mt: 4, mb: 1.5 }}>
      {children}
    </Typography>
  ),
  h3: ({ children }) => (
    <Typography variant="h3" sx={{ mt: 3, mb: 1 }}>
      {children}
    </Typography>
  ),
  p: ({ children }) => <Typography sx={{ mb: 1.5 }}>{children}</Typography>,
  ul: ({ children }) => (
    <Box component="ul" sx={{ mt: 0, mb: 1.5, pl: 3 }}>
      {children}
    </Box>
  ),
  ol: ({ children }) => (
    <Box component="ol" sx={{ mt: 0, mb: 1.5, pl: 3 }}>
      {children}
    </Box>
  ),
  li: ({ children }) => (
    <Typography component="li" sx={{ mb: 0.5 }}>
      {children}
    </Typography>
  ),
  // Every link in these documents leads off the app
  a: ({ href, children }) => (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  ),
  code: ({ children }) => (
    <Box
      component="code"
      sx={{
        px: 0.5,
        borderRadius: 0.5,
        bgcolor: 'action.hover',
        fontSize: '0.9em',
        overflowWrap: 'anywhere',
      }}
    >
      {children}
    </Box>
  ),
  hr: () => <Divider sx={{ my: 3 }} />,
};

// react-markdown builds React elements and leaves raw HTML out, so no dangerouslySetInnerHTML
export function MarkdownDocument({ content }: { content: string }) {
  return (
    <Box sx={{ maxWidth: 720 }}>
      <ReactMarkdown components={components}>{content}</ReactMarkdown>
    </Box>
  );
}
