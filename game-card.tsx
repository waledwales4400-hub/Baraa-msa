import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { Game } from "@workspace/api-client-react";
import { ChevronLeft } from "lucide-react";

export function GameCard({ game }: { game: Game }) {
  return (
    <Link href={`/games/${game.id}`}>
      <Card className="group cursor-pointer overflow-hidden border-white/5 bg-card/50 hover:bg-card hover:border-primary/50 transition-all duration-300 hover:glow-box-hover h-full">
        <div className="relative aspect-[4/3] overflow-hidden bg-secondary">
          {game.imageUrl ? (
            <img 
              src={game.imageUrl} 
              alt={game.name} 
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
              <span className="font-bold text-2xl text-white/50">{game.name}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-80" />
          
          <div className="absolute bottom-4 right-4 left-4 flex items-end justify-between">
            <div>
              <Badge variant="secondary" className="mb-2 bg-black/50 backdrop-blur text-white border-white/10">
                شحن فوري
              </Badge>
              <h3 className="font-bold text-xl text-white group-hover:text-primary transition-colors">{game.name}</h3>
            </div>
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all">
              <ChevronLeft className="w-5 h-5" />
            </div>
          </div>
        </div>
      </Card>
    </Link>
  );
}
