import { Link, useLocation } from "wouter";
import { useGetMe, useGetWallet, useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, LogOut, User, LayoutDashboard, Menu, Bell, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: user, isLoading: isUserLoading } = useGetMe({ query: { queryKey: getGetMeQueryKey(), retry: false } });
  const { data: wallet } = useGetWallet({ query: { enabled: !!user, queryKey: ['/api/wallet'] } });
  const logout = useLogout();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/");
      }
    });
  };

  const isAdmin = user?.role === "admin";

  function handleSectionNav(sectionId: string) {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    } else {
      // Navigate to home then scroll after page load
      setLocation("/");
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 150);
    }
    setMobileMenuOpen(false);
  }

  const NavLinks = () => (
    <>
      <Link href="/"><span className="text-sm font-medium hover:text-primary transition-colors cursor-pointer">الرئيسية</span></Link>
      <span
        className="text-sm font-medium hover:text-primary transition-colors cursor-pointer"
        onClick={() => handleSectionNav("games")}
      >
        الألعاب
      </span>
      <span
        className="text-sm font-medium hover:text-primary transition-colors cursor-pointer"
        onClick={() => handleSectionNav("how-it-works")}
      >
        كيف تعمل
      </span>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer group">
                <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center border border-primary/50 group-hover:glow-box transition-all">
                  <div className="w-4 h-4 bg-primary rounded-sm rotate-45" />
                </div>
                <span className="font-bold text-lg tracking-tight glow-text">منصة شحن</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <NavLinks />
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {isUserLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            ) : user ? (
              <div className="flex items-center gap-4">
                <Link href="/deposit">
                  <Button variant="outline" size="sm" className="hidden sm:flex border-primary/50 text-primary hover:bg-primary/10">
                    <Wallet className="w-4 h-4 ml-2" />
                    <span dir="ltr" className="font-mono">{wallet?.balance || '0.00'} EGP</span>
                  </Button>
                </Link>
                
                <Link href="/notifications">
                  <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
                    <Bell className="w-5 h-5" />
                    {/* Placeholder for unread indicator */}
                  </Button>
                </Link>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="pl-0 gap-2">
                      <div className="w-8 h-8 rounded-full bg-secondary border border-white/10 flex items-center justify-center">
                        <User className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <span className="hidden sm:inline font-medium">{user.username}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="p-2 border-b border-white/10 mb-2">
                      <p className="font-medium text-sm">{user.fullName || user.username}</p>
                      <p className="text-xs text-muted-foreground mt-1">{user.email}</p>
                    </div>
                    <div className="sm:hidden p-2 border-b border-white/10 mb-2 flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">الرصيد</span>
                      <span dir="ltr" className="font-mono text-sm text-primary font-bold">{wallet?.balance || '0.00'} EGP</span>
                    </div>
                    {isAdmin && (
                      <>
                        <DropdownMenuItem onClick={() => setLocation("/admin")} className="cursor-pointer">
                          <LayoutDashboard className="w-4 h-4 ml-2" />
                          لوحة التحكم (أدمن)
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onClick={() => setLocation("/profile")} className="cursor-pointer">
                      <User className="w-4 h-4 ml-2" />
                      الملف الشخصي
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/wallet")} className="cursor-pointer">
                      <Wallet className="w-4 h-4 ml-2" />
                      المحفظة
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/orders")} className="cursor-pointer">
                      سجل الطلبات
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-destructive focus:bg-destructive/10">
                      <LogOut className="w-4 h-4 ml-2" />
                      تسجيل خروج
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" className="hidden sm:flex">تسجيل دخول</Button>
                </Link>
                <Link href="/register">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90 glow-box-hover">حساب جديد</Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] border-r-white/10">
                <div className="flex flex-col gap-6 mt-8">
                  <NavLinks />
                  {!user && (
                    <div className="flex flex-col gap-2 mt-4 border-t border-white/10 pt-4">
                      <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                        <Button variant="outline" className="w-full">تسجيل دخول</Button>
                      </Link>
                      <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                        <Button className="w-full">حساب جديد</Button>
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t border-white/10 py-12 mt-20 bg-card">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center border border-primary/50">
                  <div className="w-3 h-3 bg-primary rounded-[2px] rotate-45" />
                </div>
                <span className="font-bold text-lg">منصة شحن</span>
              </div>
              <p className="text-muted-foreground text-sm leading-relaxed max-w-sm">
                المنصة الأولى والأسرع في العالم العربي لشحن ألعابك المفضلة. نقدم خدمات آمنة وسريعة مع دعم فني على مدار الساعة.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">روابط سريعة</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/"><span className="hover:text-primary transition-colors cursor-pointer">الرئيسية</span></Link></li>
                <li><Link href="/#games"><span className="hover:text-primary transition-colors cursor-pointer">الألعاب</span></Link></li>
                <li><Link href="/register"><span className="hover:text-primary transition-colors cursor-pointer">حساب جديد</span></Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-foreground">الدعم الفني</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/contact"><span className="hover:text-primary transition-colors cursor-pointer">تواصل معنا</span></Link></li>
                <li><Link href="/privacy"><span className="hover:text-primary transition-colors cursor-pointer">سياسة الخصوصية</span></Link></li>
                <li><Link href="/terms"><span className="hover:text-primary transition-colors cursor-pointer">شروط الاستخدام</span></Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-white/5 mt-12 pt-8 text-center text-xs text-muted-foreground">
            جميع الحقوق محفوظة &copy; {new Date().getFullYear()} منصة شحن الألعاب
          </div>
        </div>
      </footer>
    </div>
  );
}
