import { useGetGames } from "@workspace/api-client-react";
import { GameCard } from "@/components/game-card";
import { Skeleton } from "@/components/ui/skeleton";

export function GamesGrid() {
  const { data: games, isLoading } = useGetGames();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="aspect-[4/3] rounded-xl overflow-hidden relative">
            <Skeleton className="w-full h-full" />
          </div>
        ))}
      </div>
    );
  }

  const activeGames = games?.filter(g => g.isActive) || [];

  if (activeGames.length === 0) {
    return (
      <div className="text-center py-12 border border-white/10 rounded-xl bg-card">
        <p className="text-muted-foreground">لا توجد ألعاب متاحة حالياً</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {activeGames.map(game => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
