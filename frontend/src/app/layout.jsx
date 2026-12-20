import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata = {
  title: "Global Business Network",
  description: "Global Business Network — Connect, join business circles, and participate in online and offline meetings",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-gray-50 text-gray-900">
        <Toaster position="top-center" />
        {children}
      </body>
    </html>
  );
}
