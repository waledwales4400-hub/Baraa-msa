import { DepositForm } from "@/components/deposit-form";
import { useLocation } from "wouter";

export default function DepositPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-4 py-12 max-w-xl">
      <div className="bg-card border border-white/10 rounded-2xl p-6 md:p-8 shadow-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold mb-2">إيداع رصيد</h1>
          <p className="text-muted-foreground">أضف رصيد لمحفظتك لتتمكن من الشحن الفوري</p>
        </div>
        
        <DepositForm onSuccess={() => setLocation("/wallet")} />
      </div>
    </div>
  );
}
