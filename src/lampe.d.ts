// Types du moteur commun de la lampe, chargé depuis https://getget.space/lampe.js (voir loadLampe).
type Rgb = [number, number, number];
interface LampeBall { dx: number; dy: number; r: number; T: number }
interface LampeIdentity { pal: Rgb[]; LW: number; LH: number; bottom: LampeBall[]; top: LampeBall[] }
interface LampeCtrl { gx: number; gy: number; hover: boolean; mx: number; my: number; sv?: number; heat?: number; calme?: boolean }
interface LampeEngine {
  place(gx: number, gy: number): void;
  step(dt: number, ctrl: LampeCtrl): void;
  draw(w: number, h: number, k: number, oy?: number): void;
  setIdentity(id: LampeIdentity, ms?: number): void;
  identity(): LampeIdentity;
}
type GetgetLampe = {
  LENT: number;
  identity(seed: string | null, vary?: boolean): LampeIdentity;
  makeLava(cv: HTMLCanvasElement, id?: LampeIdentity, opts?: { dpr?: number }): LampeEngine | null;
  layout(w: number, h: number, id: LampeIdentity, o?: { t?: number; sy?: number; top?: number; size?: number }): { gx: number; gy: number; k: number };
};
interface Window { GetgetLampe?: GetgetLampe }
