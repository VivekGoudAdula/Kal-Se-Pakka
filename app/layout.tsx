import "@fontsource/fredoka/latin-600.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-800.css";
import "./style.css";
import "@fontsource/noto-sans-telugu/telugu-600.css";

export const metadata = { title: "Kal Se Pakka · Squats with Mummy", description: "A hands-free squat coach in Hindi, Telugu and English. Mummy counts your reps, roasts your excuses and listens when you need to stop." };

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
