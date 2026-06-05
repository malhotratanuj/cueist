import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Star, Trophy, Award, UserCircle } from "lucide-react";
import { useGetProfile } from "@workspace/api-client-react";
import { useClerk, useAuth } from "@clerk/react";

export default function ProfilePage() {
  const { isSignedIn } = useAuth();
  const { openSignIn } = useClerk();
  const { data: profile, isLoading } = useGetProfile({ query: { enabled: !!isSignedIn, queryKey: ["profile", isSignedIn] } });

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="h-14 border-b bg-white flex items-center px-4 gap-4 shadow-sm">
        <Button asChild variant="ghost" size="icon" className="rounded-full" data-testid="btn-back">
          <Link href="/map">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <span className="font-bold tracking-tight">Profile</span>
      </header>

      <div className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {isLoading ? (
          <>
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </>
        ) : profile ? (
          <>
            <Card className="p-6 rounded-2xl border-0 shadow-sm bg-gradient-to-br from-primary/5 to-secondary/5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-2xl font-bold text-primary" data-testid="text-username-initial">
                    {profile.username.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="font-bold text-lg" data-testid="text-username">{profile.username}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-sm text-muted-foreground" data-testid="text-total-points">
                      <Star className="h-3.5 w-3.5 text-amber-500" />
                      {profile.totalPoints} pts
                    </span>
                    <span className="flex items-center gap-1 text-sm text-muted-foreground" data-testid="text-leaderboard-rank">
                      <Trophy className="h-3.5 w-3.5 text-primary" />
                      Rank #{profile.leaderboardRank}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">
                  Badges Earned
                </h2>
                <span className="text-sm font-medium text-primary" data-testid="text-badge-count">
                  {profile.badges.length}
                </span>
              </div>

              {profile.badges.length === 0 ? (
                <Card className="p-6 rounded-2xl border-dashed text-center text-muted-foreground text-sm">
                  Complete concepts to earn your first badge
                </Card>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {profile.badges.map((badge) => (
                    <Card
                      key={badge.id}
                      className="p-4 rounded-2xl border-0 shadow-sm"
                      data-testid={`card-badge-${badge.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                          <Award className="h-4 w-4 text-amber-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate" data-testid={`text-badge-name-${badge.id}`}>
                            {badge.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">{badge.branchName}</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            <Button asChild variant="outline" className="w-full rounded-xl" data-testid="btn-view-leaderboard">
              <Link href="/leaderboard">
                <Trophy className="h-4 w-4 mr-2" />
                View Leaderboard
              </Link>
            </Button>
          </>
        ) : !isSignedIn ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <UserCircle className="h-16 w-16 text-muted-foreground/40" />
            <div>
              <p className="font-semibold text-lg">Sign in to see your profile</p>
              <p className="text-sm text-muted-foreground mt-1">Track your progress, points and badges</p>
            </div>
            <Button className="rounded-xl px-6" onClick={() => openSignIn()}>
              Sign in
            </Button>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">Failed to load profile.</div>
        )}
      </div>
    </div>
  );
}
