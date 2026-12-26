import type {Metadata} from "next";
import "./globals.css";
export const metadata:Metadata={title:"APIForge | API Testing Workspace",description:"Send HTTP requests, inspect responses and monitor endpoints."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
