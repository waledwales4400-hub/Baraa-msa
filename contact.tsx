import { Mail, MessageCircle, Phone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ContactPage() {
  return <div className="container mx-auto max-w-4xl px-4 py-12" dir="rtl">
    <div className="mb-10"><h1 className="text-4xl font-black">تواصل معنا</h1><p className="mt-3 text-muted-foreground">فريق الدعم جاهز لمساعدتك في الإيداعات والطلبات والشحن.</p></div>
    <div className="grid gap-5 md:grid-cols-3">
      <ContactCard icon={<MessageCircle />} title="الدردشة" text="تواصل معنا عبر قنوات الدعم المتاحة خلال أوقات العمل." />
      <ContactCard icon={<Mail />} title="البريد الإلكتروني" text="support@gamecharge.example" />
      <ContactCard icon={<Phone />} title="الهاتف" text="سيتم نشر رقم الدعم من إعدادات المنصة." />
    </div>
  </div>;
}

function ContactCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return <Card className="border-white/10"><CardHeader><div className="mb-2 text-primary">{icon}</div><CardTitle>{title}</CardTitle></CardHeader><CardContent className="text-sm text-muted-foreground">{text}</CardContent></Card>;
}