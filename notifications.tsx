import { useGetNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getGetNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Check, ShoppingBag, Wallet, Info, Megaphone } from "lucide-react";
import { NotificationType } from "@workspace/api-client-react";
import { useLocation } from "wouter";

const NotificationIcon = ({ type, isRead }: { type?: NotificationType, isRead: boolean }) => {
  const baseClass = `w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isRead ? 'opacity-50 grayscale' : ''}`;
  
  switch(type) {
    case 'order': return <div className={`${baseClass} bg-primary/20 text-primary`}><ShoppingBag className="w-5 h-5"/></div>;
    case 'deposit': return <div className={`${baseClass} bg-success/20 text-success`}><Wallet className="w-5 h-5"/></div>;
    case 'system': return <div className={`${baseClass} bg-warning/20 text-warning`}><Info className="w-5 h-5"/></div>;
    case 'promotion': return <div className={`${baseClass} bg-accent/20 text-accent`}><Megaphone className="w-5 h-5"/></div>;
    default: return <div className={`${baseClass} bg-secondary text-muted-foreground`}><Bell className="w-5 h-5"/></div>;
  }
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { data: notifications, isLoading } = useGetNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() })
    });
  };

  const handleNotificationClick = (notif: any) => {
    if (!notif.isRead) {
      markRead.mutate({ notificationId: notif.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() })
      });
    }
    
    if (notif.type === 'order' && notif.relatedId) {
      setLocation(`/orders/${notif.relatedId}`);
    } else if (notif.type === 'deposit') {
      setLocation(`/wallet`);
    }
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  return (
    <div className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
            الإشعارات
            {unreadCount > 0 && <span className="bg-primary text-primary-foreground text-sm py-1 px-3 rounded-full font-mono">{unreadCount}</span>}
          </h1>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={markAllRead.isPending}>
            <Check className="w-4 h-4 ml-2" />
            تحديد الكل كمقروء
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">جاري التحميل...</div>
      ) : !notifications || notifications.length === 0 ? (
        <Card className="border-white/10 bg-card">
          <CardContent className="p-12 text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mb-4">
              <Bell className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">لا توجد إشعارات</h3>
            <p className="text-muted-foreground">أنت مطلع على كل شيء</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {notifications.map(notif => (
            <div 
              key={notif.id}
              onClick={() => handleNotificationClick(notif)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex gap-4 ${
                !notif.isRead 
                  ? 'bg-card border-primary/30 shadow-[0_0_15px_-5px_rgba(0,240,255,0.1)]' 
                  : 'bg-card/50 border-white/5 hover:bg-card hover:border-white/10'
              }`}
            >
              <NotificationIcon type={notif.type} isRead={notif.isRead} />
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h4 className={`font-bold ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>{notif.title}</h4>
                  <span className="text-xs text-muted-foreground whitespace-nowrap" dir="ltr">
                    {format(new Date(notif.createdAt), "dd MMM, HH:mm")}
                  </span>
                </div>
                <p className={`text-sm ${!notif.isRead ? 'text-muted-foreground' : 'text-muted-foreground/60'}`}>{notif.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
