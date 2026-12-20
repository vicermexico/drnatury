import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ArrowLeft, ShoppingCart, Package } from "lucide-react";

interface ProductoCompra {
  id: string;
  palabra_clave: string;
  nombre_generico: string;
  marca_sugerida: string;
  tienda_sugerida: string;
  presentacion: string | null;
  costo_estimado_mxn: number;
  categoria: string;
  imagen_url: string | null;
}

const ETIQUETA_CATEGORIA: Record<string, string> = {
  proteina: "Proteínas",
  lacteo: "Lácteos",
  carbohidrato: "Carbohidratos",
  grasa: "Grasas y semillas",
  fruta: "Frutas",
  verdura: "Verduras",
  otro: "Otros",
};

const ORDEN_CATEGORIA = ["proteina", "lacteo", "carbohidrato", "fruta", "verdura", "grasa", "otro"];

export default async function MiMandadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireAuth();
  const supabase = await createClient();

  const { data: receta } = await supabase
    .from("recetas")
    .select("id, patient_id")
    .eq("id", id)
    .single();

  if (!receta || receta.patient_id !== user.id) {
    notFound();
  }

  const { data: comidas } = await supabase
    .from("receta_plan_comidas")
    .select("productos_dieta ( ingredientes_texto )")
    .eq("receta_id", id);

  const textosIngredientes = (comidas ?? [])
    .map((c) => {
      const producto = Array.isArray(c.productos_dieta) ? c.productos_dieta[0] : c.productos_dieta;
      return producto?.ingredientes_texto ?? "";
    })
    .join(" | ")
    .toLowerCase();

  const { data: catalogo } = await supabase
    .from("productos_compra")
    .select(
      "id, palabra_clave, nombre_generico, marca_sugerida, tienda_sugerida, presentacion, costo_estimado_mxn, categoria, imagen_url"
    )
    .eq("activo", true);

  const productosUsados: ProductoCompra[] = (catalogo ?? []).filter((p) =>
    textosIngredientes.includes(p.palabra_clave.toLowerCase())
  );

  const porCategoria = new Map<string, ProductoCompra[]>();
  for (const p of productosUsados) {
    if (!porCategoria.has(p.categoria)) porCategoria.set(p.categoria, []);
    porCategoria.get(p.categoria)!.push(p);
  }

  const costoTotal = productosUsados.reduce((acc, p) => acc + Number(p.costo_estimado_mxn), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="p-4 max-w-2xl mx-auto">
        <Link
          href={`/paciente/receta/${id}`}
          className="inline-flex items-center gap-1 text-sm text-slate-500 mb-4 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" /> Volver a mi dieta
        </Link>

        <div className="flex items-center gap-2 mb-1">
          <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-4.5 h-4.5 text-white" strokeWidth={2} />
          </div>
          <h1 className="text-xl font-semibold text-slate-900">Mi mandado</h1>
        </div>
        <p className="text-sm text-slate-500 mb-5">
          Los productos que necesitas comprar para tu dieta, con la marca y tienda sugeridas.
        </p>

        {productosUsados.length === 0 ? (
          <p className="text-sm text-slate-500">
            Todavía no hay un mandado generado para esta receta.
          </p>
        ) : (
          <>
            <div className="rounded-xl border border-slate-200 bg-white p-4 mb-5 flex items-center justify-between shadow-sm">
              <span className="text-sm text-slate-500">Costo total aproximado</span>
              <span className="text-lg font-semibold text-emerald-700">
                ${costoTotal.toLocaleString("es-MX")} MXN
              </span>
            </div>

            <div className="space-y-5">
              {ORDEN_CATEGORIA.filter((cat) => porCategoria.has(cat)).map((cat) => (
                <div key={cat}>
                  <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                    {ETIQUETA_CATEGORIA[cat] ?? cat}
                  </h2>
                  <div className="space-y-2">
                    {porCategoria.get(cat)!.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 flex items-center gap-3 shadow-sm"
                      >
                        {p.imagen_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.imagen_url}
                            alt={p.nombre_generico}
                            className="w-12 h-12 object-cover rounded-lg border border-slate-200 bg-slate-50 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                            <Package className="w-5 h-5 text-slate-300" strokeWidth={1.5} />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-slate-800">{p.nombre_generico}</p>
                          <p className="text-xs text-slate-500">
                            {p.marca_sugerida} · {p.presentacion}
                          </p>
                          <p className="text-xs text-slate-400">{p.tienda_sugerida}</p>
                        </div>
                        <span className="text-sm font-medium text-slate-700 shrink-0">
                          ${Number(p.costo_estimado_mxn).toLocaleString("es-MX")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-400 mt-6">
              Los costos son aproximados y pueden variar según la tienda, la región y la fecha.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
