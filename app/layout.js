export const metadata = {
  title: 'BY KEJIAN — Photography · Travel · Journal',
  description: 'Photography, travel stories and visual journal by Kejian.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
