import { useGetMindMap } from "@workspace/api-client-react";
import { PoolTableCanvas } from "@/components/map/PoolTableCanvas";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { User, Trophy } from "lucide-react";
import { Show } from "@clerk/react";

export default function MapPage() {
  const { data: mindMap, isLoading } = useGetMindMap(1); // 1 = WhatsApp

  return (
    <div className="h-[100dvh] w-full flex flex-col bg-[#0f1525] overflow-hidden">
      <header className="h-14 flex items-center justify-between px-4 z-50 shrink-0">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="cueist" className="w-6 h-6" />
          <span className="font-bold tracking-tight text-white">cueist</span>
          {mindMap && (
            <>
              <div className="h-4 w-px bg-white/20 mx-2" />
              <span className="text-sm font-medium text-white/60">{mindMap.product.name}</span>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <Show when="signed-out">
            <Button asChild variant="outline" size="sm" className="rounded-full h-8">
              <Link href="/sign-up" data-testid="link-header-signup">Sign up to save progress</Link>
            </Button>
          </Show>
          <Show when="signed-in">
            <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9">
              <Link href="/leaderboard" data-testid="link-nav-leaderboard">
                <Trophy className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className="rounded-full h-9 w-9">
              <Link href="/profile" data-testid="link-nav-profile">
                <User className="h-4 w-4" />
              </Link>
            </Button>
          </Show>
        </div>
      </header>

      <main className="flex-1 relative w-full h-full">
        {isLoading ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <Skeleton className="w-24 h-24 rounded-full" />
              <Skeleton className="w-48 h-6 rounded-md" />
            </div>
          </div>
        ) : mindMap ? (
          <PoolTableCanvas mindMap={mindMap} />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            Failed to load mind map.
          </div>
        )}
      </main>
    </div>
  );
}
