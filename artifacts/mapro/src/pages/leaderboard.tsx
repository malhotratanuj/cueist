import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Trophy, Medal, Star } from "lucide-react";
import { useGetLeaderboard, getGetLeaderboardQueryKey } from "@workspace/api-client-react";

const WHATSAPP_PRODUCT_ID = 1;

export default function LeaderboardPage() {
  const { data: leaderboard, isLoading } = useGetLeaderboard(WHATSAPP_PRODUCT_ID, undefined, {
    query: { queryKey: getGetLeaderboardQueryKey(WHATSAPP_PRODUCT_ID) },
  });

  function rankIcon(rank: number) {
    if (rank === 1) return <Trophy className="h-4 w-4 text-amber-500" />;
    if (rank === 2) return <Medal className="h-4 w-4 text-slate-400" />;
    if (rank === 3) return <Medal className="h-4 w-4 text-amber-700" />;
    return <span className="w-4 text-center text-sm font-bold text-muted-foreground">#{rank}</span>;
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="h-14 border-b bg-white flex items-center px-4 gap-4 shadow-sm">
        <Button asChild variant="ghost" size="icon" className="rounded-full" data-testid="btn-back">
          <Link href="/map">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="font-bold tracking-tight">Leaderboard</span>
        <span className="text-sm text-muted-foreground ml-1">WhatsApp</span>
      </header>

      <div className="max-w-lg mx-auto px-4 py-8">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : leaderboard && leaderboard.length > 0 ? (
          <div className="space-y-2">
            {leaderboard.map((entry) => (
              <Card
                key={entry.userId}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl border-0 shadow-sm ${
                  entry.rank <= 3 ? "bg-gradient-to-r from-amber-50 to-transparent" : ""
                }`}
                data-testid={`card-leaderboard-${entry.rank}`}
              >
                <div className="w-8 flex items-center justify-center shrink-0">
                  {rankIcon(entry.rank)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate" data-testid={`text-leaderboard-username-${entry.rank}`}>
                    {entry.username}
                  </p>
                  {entry.badgeCount > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {entry.badgeCount} badge{entry.badgeCount !== 1 ? "s" : ""}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0" data-testid={`text-leaderboard-points-${entry.rank}`}>
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  <span className="font-bold text-sm">{entry.totalPoints}</span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-muted-foreground">
            <Trophy className="h-12 w-12 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Be the first on the leaderboard!</p>
            <Button asChild className="mt-4 rounded-xl" data-testid="btn-start-learning">
              <Link href="/map">Start Learning</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
