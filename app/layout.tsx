import "@fontsource/fredoka/latin-600.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-800.css";
import "./style.css";

export const metadata = { title: "Kal Se Pakka · Talk to Mummy", description: "Get ready for squats with Mummy." };

export default function Layout({children}: {children: React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
