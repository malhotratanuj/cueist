import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-secondary/20 blur-[120px] rounded-full pointer-events-none" />

      <header className="px-6 py-4 flex items-center justify-between z-10 relative">
        <div className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="cueist" className="w-8 h-8" />
          <span className="font-bold text-xl tracking-tight text-foreground">cueist</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/sign-in" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-signin">
            Sign In
          </Link>
          <Button asChild variant="default" size="sm" className="rounded-full shadow-sm hover:shadow-md transition-all">
            <Link href="/sign-up" data-testid="link-signup">Get Started</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 z-10 relative">
        <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm text-primary mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <span className="flex h-2 w-2 rounded-full bg-primary mr-2 animate-pulse"></span>
          Now featuring WhatsApp product teardown
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl leading-[1.1] mb-6 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100">
          Learn PM the <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">fun way</span>
        </h1>
        
        <p className="text-xl text-muted-foreground max-w-2xl mb-10 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-200">
          Your intelligent companion for mastering Product Management. Explore interactive mind maps anchored in real-world products you already use.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-300">
          <Button asChild size="lg" className="rounded-full px-8 h-14 text-base shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
            <Link href="/map" data-testid="btn-explore">
              Explore WhatsApp Table
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full px-8 h-14 text-base bg-white/50 backdrop-blur-sm border-gray-200 hover:bg-white/80 transition-all">
            <Link href="/sign-up" data-testid="btn-create-account">
              Create Free Account
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
