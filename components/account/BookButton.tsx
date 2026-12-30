'use client';

// A button that is also a link. It has to live in a client component: a server
// page cannot hand the Link component itself to MUI's Button.
import Link from 'next/link';
import { Button, type ButtonProps } from '@mui/material';

export default function BookButton({ href, ...props }: Omit<ButtonProps, 'href'> & { href: string }) {
  return <Button component={Link} href={href} {...props} />;
}
