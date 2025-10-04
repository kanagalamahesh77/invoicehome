import { cn } from "@/lib/utils"
import './globals.css'
import { Inter } from 'next/font/google'
import { Metadata as Metadata } from 'next'
import Navbar from "@/components/Navbar"
import Providers from "@/components/Providers"

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Create Invoice',
  description: 'Create your own Invoice',
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="light">
      <Providers>
      <body className={cn(
        'min-h-screen font-sans antialiased grainy bg-gray-100 dark:bg-gray-600 dark:text-white',
        inter.className
      )}>        
        <Navbar />
        {children}
      </body>
      </Providers>
    </html>
  )
}
