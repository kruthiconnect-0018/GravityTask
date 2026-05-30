import './globals.css';

export const metadata = {
  title: 'GravityTask Dashboard',
  description: 'A Neo-Brutalist Productivity Canvas',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-brutalCream antialiased m-0 p-0">
        {children}
      </body>
    </html>
  );
}