
'use client';

import Link from 'next/link';
import { Logo } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Menu, Newspaper, BarChart3, History } from 'lucide-react';

const navLinks = [
  { href: '/trending', label: 'Trending News', icon: Newspaper },
  { href: '/history', label: 'History', icon: History },
  { href: '/stats', label: 'Stats', icon: BarChart3 },
];

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <Link href="/" className="flex items-center space-x-2 mr-auto">
          <Logo className="h-6 w-6" />
          <span className="font-bold typewriter-text inline-block">
            TruthLens AI
          </span>
        </Link>
        
        <div className="flex items-center gap-2">
          <nav className="hidden items-center gap-4 text-sm md:flex">
             <Button size="sm" asChild>
                <Link href="/">
                    Analyzer
                </Link>
             </Button>
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="transition-colors hover:text-foreground/80 text-foreground/60 flex items-center gap-1.5"
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="pr-0 pt-12">
                <nav className="flex flex-col gap-4">
                  <Button asChild>
                      <Link href="/">
                          Analyzer
                      </Link>
                  </Button>
                  {navLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="transition-colors hover:text-foreground/80 text-foreground/60 flex items-center gap-2 text-lg"
                    >
                      <link.icon className="h-5 w-5" />
                      {link.label}
                    </Link>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
