"use client";

import { Loader2, Minus, Plus, ShoppingCart } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { productPricing, sortProductImages } from "@/lib/product";
import { useCart } from "@/lib/use-cart";
import { Button } from "@/primitives/button";

const CURRENCY_FORMATTER = new Intl.NumberFormat("pt-BR", {
  currency: "BRL",
  style: "currency",
});

// The product arrives from the server page, so name, price and description are
// in the server HTML. This component only owns the interactive parts: gallery,
// quantity and add-to-cart.
export default function ProductDetailClient({ product }) {
  const router = useRouter();
  const { addItem } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const images = useMemo(() => sortProductImages(product), [product]);
  const mainImage = images[0]?.url ?? null;
  const displayedImage = selectedImage ?? mainImage;

  const { price, originalPrice, discountPercentage } = productPricing(product);

  const handleQuantityChange = (newQty) => {
    setQuantity(newQty >= 1 ? newQty : 1);
  };

  const handleAddToCart = async () => {
    setIsAdding(true);

    // addItem reports success or failure itself.
    await addItem(
      {
        id: product.id,
        name: product.name,
        price: price,
        image: mainImage,
        category: product.categories?.[0]?.name || "Geral",
      },
      quantity
    );

    setIsAdding(false);
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 md:py-14">
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 text-[0.65rem] font-medium uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-foreground"
      >
        ← Voltar
      </button>

      <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-14">
        {/* Image Section */}
        <div className="flex flex-col gap-3">
        <div className="relative aspect-[4/5] overflow-hidden rounded-sm border border-border/60 bg-muted">
          {displayedImage ? (
            <Image
              src={displayedImage}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">
              Sem imagem
            </div>
          )}

          {discountPercentage > 0 && (
            <span className="absolute left-4 top-4 bg-foreground px-2.5 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.12em] text-background">
              -{discountPercentage}%
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6">
            {images.map((img, idx) => {
              const active = img.url === displayedImage;
              return (
                <button
                  key={img.id ?? img.url}
                  type="button"
                  onClick={() => setSelectedImage(img.url)}
                  aria-label={`Ver imagem ${idx + 1}`}
                  aria-pressed={active}
                  className={`relative aspect-square overflow-hidden rounded-sm border bg-muted transition ${
                    active ? "border-foreground" : "border-border/60 opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image src={img.url} alt={`${product.name} ${idx + 1}`} fill sizes="96px" className="object-cover" />
                </button>
              );
            })}
          </div>
        )}
        </div>

        {/* Info Section */}
        <div className="flex flex-col md:pt-4">
          <div className="mb-3 flex gap-2">
            {product.categories?.map((cat) => (
              <span key={cat.id} className="text-[0.65rem] font-medium uppercase tracking-[0.25em] text-muted-foreground">
                {cat.name}
              </span>
            ))}
          </div>

          <h1 className="font-display text-3xl font-normal uppercase leading-tight tracking-[0.1em] md:text-4xl">
            {product.name}
          </h1>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-medium tracking-[0.03em] text-foreground">
              {CURRENCY_FORMATTER.format(price)}
            </span>
            {originalPrice && (
              <span className="text-lg text-muted-foreground line-through">
                {CURRENCY_FORMATTER.format(originalPrice)}
              </span>
            )}
          </div>

          <div className="mt-6 h-px w-12 bg-foreground/30" />

          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>

          <div className="mt-8 flex items-center gap-6">
            <div className="flex items-center rounded-sm border border-border">
              <Button
                size="icon"
                variant="ghost"
                className="rounded-none border-r border-border"
                disabled={quantity <= 1}
                onClick={() => handleQuantityChange(quantity - 1)}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-12 text-center text-sm font-medium">{quantity}</span>
              <Button
                size="icon"
                variant="ghost"
                className="rounded-none border-l border-border"
                disabled={quantity >= product.quantity}
                onClick={() => handleQuantityChange(quantity + 1)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <span className="text-xs uppercase tracking-[0.15em] text-muted-foreground">
              {product.quantity} disponíveis
            </span>
          </div>

          <Button
            size="lg"
            className="mt-8 h-14 rounded-sm text-[0.7rem] uppercase tracking-[0.2em]"
            disabled={product.quantity <= 0 || isAdding}
            onClick={handleAddToCart}
          >
            {isAdding ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <ShoppingCart className="mr-2 h-5 w-5" />
            )}
            {product.quantity <= 0 ? "Esgotado" : "Adicionar ao Carrinho"}
          </Button>
        </div>
      </div>
    </div>
  );
}
