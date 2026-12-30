// Keeps customer details out of Clarity session recordings.
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <div data-clarity-mask="True">{children}</div>;
}
