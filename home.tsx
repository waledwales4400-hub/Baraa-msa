import { GamesGrid } from "@/components/games-grid";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Zap, ShieldCheck, Clock, Gamepad2, Star, Users } from "lucide-react";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export default function Home() {
  const { data: user } = useGetMe({ query: { queryKey: getGetMeQueryKey(), retry: false } });

  return (
    <div className="flex flex-col gap-24 pb-20">

      {/* ── Welcome Banner ── */}
      <section className="bg-gradient-to-l from-primary/5 via-background to-accent/5 border-b border-white/5 py-3">
        <div className="container mx-auto px-4 flex items-center justify-center gap-3 text-center flex-wrap">
          <Gamepad2 className="w-5 h-5 text-primary shrink-0" />
          <p className="text-sm text-muted-foreground">
            أهلاً بك في{" "}
            <span className="font-bold text-foreground">منصة شحن الألعاب</span>
            {" "}— وجهتك الموثوقة لشحن ألعابك المفضلة بأسعار تنافسية وبضمان كامل
          </p>
          <div className="flex items-center gap-1 text-xs text-primary/80">
            <Star className="w-3 h-3 fill-primary text-primary" />
            <span>موثوق من آلاف اللاعبين</span>
          </div>
        </div>
      </section>

      {/* ── Hero Section ── */}
      <section className="relative pt-10 pb-32 overflow-hidden">
        {/* Background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

        <div className="container mx-auto px-4 relative z-10 text-center">
          <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 transition-colors">
            منصة شحن الألعاب الموثوقة
          </Badge>
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tight">
            اشحن ألعابك{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-l from-primary to-accent glow-text">
              باحترافية وأمان تام
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            منصة متكاملة لشحن جواهر وشدات الألعاب بطريقة رسمية ومضمونة 100%.
            ادفع محلياً واشحن عالمياً في ثوانٍ.
          </p>

          {!user ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 bg-primary text-primary-foreground hover:bg-primary/90 glow-box-hover">
                  ابدأ الآن، سجل حسابك
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto text-lg h-14 px-8"
                onClick={() => scrollTo("games")}
              >
                تصفح الألعاب
              </Button>
            </div>
          ) : (
            <Button
              size="lg"
              className="text-lg h-14 px-8 bg-primary text-primary-foreground hover:bg-primary/90 glow-box-hover"
              onClick={() => scrollTo("games")}
            >
              تصفح الألعاب واشحن الآن
            </Button>
          )}
        </div>
      </section>

      {/* ── Stats Strip ── */}
      <section className="container mx-auto px-4 -mt-16">
        <div className="grid grid-cols-3 gap-4 bg-card border border-white/10 rounded-2xl p-6">
          <div className="text-center">
            <div className="text-2xl font-black text-primary mb-1">+5</div>
            <div className="text-xs text-muted-foreground">ألعاب مدعومة</div>
          </div>
          <div className="text-center border-x border-white/10">
            <div className="text-2xl font-black text-primary mb-1">24/7</div>
            <div className="text-xs text-muted-foreground">دعم متواصل</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-black text-primary mb-1">100%</div>
            <div className="text-xs text-muted-foreground">شحن مضمون</div>
          </div>
        </div>
      </section>

      {/* ── Games Section ── */}
      <section id="games" className="container mx-auto px-4 scroll-mt-20">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">الألعاب المدعومة</h2>
            <p className="text-muted-foreground">اختر لعبتك المفضلة وابدأ الشحن الفوري</p>
          </div>
        </div>
        <GamesGrid />
      </section>

      {/* ── How it Works ── */}
      <section id="how-it-works" className="container mx-auto px-4 scroll-mt-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold mb-4">كيف تعمل المنصة؟</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            ثلاث خطوات بسيطة تفصلك عن شحن حسابك في لعبتك المفضلة
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-card border border-white/5 rounded-2xl p-8 text-center relative group hover:border-primary/30 transition-colors">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 text-primary group-hover:scale-110 transition-transform">
              <span className="text-2xl font-bold">1</span>
            </div>
            <h3 className="text-xl font-bold mb-3">اشحن محفظتك</h3>
            <p className="text-muted-foreground">
              أضف رصيداً لمحفظتك عبر طرق الدفع المحلية المتاحة (سيريتل كاش، شام كاش)
            </p>
          </div>

          <div className="bg-card border border-white/5 rounded-2xl p-8 text-center relative group hover:border-primary/30 transition-colors">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 text-primary group-hover:scale-110 transition-transform">
              <span className="text-2xl font-bold">2</span>
            </div>
            <h3 className="text-xl font-bold mb-3">اختر الباقة</h3>
            <p className="text-muted-foreground">
              اختر اللعبة وأدخل معرف اللاعب (ID) ثم اختر باقة الشحن المناسبة لك
            </p>
          </div>

          <div className="bg-card border border-white/5 rounded-2xl p-8 text-center relative group hover:border-primary/30 transition-colors">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6 text-primary group-hover:scale-110 transition-transform">
              <span className="text-2xl font-bold">3</span>
            </div>
            <h3 className="text-xl font-bold mb-3">شحن فوري موثوق</h3>
            <p className="text-muted-foreground">
              يُخصم المبلغ من محفظتك ويصل الشحن إلى حسابك في اللعبة بسرعة وأمان
            </p>
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="flex items-center gap-4 bg-secondary/50 p-6 rounded-xl border border-white/5">
            <Zap className="w-10 h-10 text-primary shrink-0" />
            <div>
              <h4 className="font-bold">شحن فوري</h4>
              <p className="text-sm text-muted-foreground">استلم طلبك في أسرع وقت ممكن</p>
            </div>
          </div>
          <div className="flex items-center gap-4 bg-secondary/50 p-6 rounded-xl border border-white/5">
            <ShieldCheck className="w-10 h-10 text-primary shrink-0" />
            <div>
              <h4 className="font-bold">مضمون 100%</h4>
              <p className="text-sm text-muted-foreground">طرق شحن رسمية وآمنة تماماً</p>
            </div>
          </div>
          <div className="flex items-center gap-4 bg-secondary/50 p-6 rounded-xl border border-white/5">
            <Clock className="w-10 h-10 text-primary shrink-0" />
            <div>
              <h4 className="font-bold">دعم 24/7</h4>
              <p className="text-sm text-muted-foreground">متواجدون دائماً لخدمتك</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
