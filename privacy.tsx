export default function PrivacyPage() {
  return <LegalPage title="سياسة الخصوصية">
    <p>نحترم خصوصيتك ونستخدم بياناتك لتقديم خدمات التسجيل والمحفظة وتنفيذ طلبات الشحن فقط.</p>
    <h2>البيانات التي نحتفظ بها</h2><p>قد نحتفظ ببيانات الحساب، تفاصيل الطلبات، وسجلات الإيداع اللازمة للتحقق والدعم والمحاسبة.</p>
    <h2>الإيصالات</h2><p>تُستخدم صور إيصالات الدفع لمراجعة الإيداع، ولا تكون متاحة للعامة. يقتصر الوصول عليها على صاحب الطلب وفريق الإدارة المصرح.</p>
    <h2>حماية البيانات</h2><p>نطبق جلسات آمنة وصلاحيات منفصلة، ولا نطلب كلمات مرور حسابات الألعاب أو بيانات الدفع السرية.</p>
  </LegalPage>;
}

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return <article className="container mx-auto max-w-3xl px-4 py-12 prose prose-invert" dir="rtl"><h1>{title}</h1>{children}</article>;
}