"use client";

import { useState, useEffect, useRef } from "react";
import { searchProducts, searchByBarcode } from "@/app/actions/products";
import { Product } from "@prisma/client";
import { BarcodeScannerModal } from "@/components/addfood/BarcodeScannerModal";

export type SearchProduct = Product & {
  isExternal?: boolean;
  barcode?: string | null;
};

interface ProductSearchInputProps {
  value: string;
  onChange: (val: string) => void;
  onSelectProduct: (product: SearchProduct) => void;
}

export function ProductSearchInput({
                                     value,
                                     onChange,
                                     onSelectProduct,
                                   }: ProductSearchInputProps) {
  const [searchResults, setSearchResults] = useState<SearchProduct[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideAction = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideAction);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideAction);
    };
  }, []);

  useEffect(() => {
    const cleanValue = value.trim();

    if (!cleanValue || cleanValue.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setHasSearched(false);
      setIsOpen(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(false);

    const timer = setTimeout(async () => {
      try {
        const isBarcodeQuery = /^\d{8,13}$/.test(cleanValue);

        if (isBarcodeQuery) {
          const barcodeProduct = await searchByBarcode(cleanValue);
          const results = barcodeProduct ? [barcodeProduct as SearchProduct] : [];
          setSearchResults(results);
        } else {
          const products = await searchProducts(cleanValue);
          setSearchResults(products as SearchProduct[]);
        }
      } catch (error) {
        console.error("Помилка під час пошуку продуктів:", error);
      } finally {
        setIsSearching(false);
        setHasSearched(true);
        setIsOpen(true);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value]);

  const handleScanSuccess = (scannedCode: string) => {
    onChange(scannedCode);
  };

  const isBarcode = /^\d{8,13}$/.test(value.trim());

  return (
    <div className="relative" ref={containerRef}>
      <label className="text-xs font-semibold text-slate-600 block mb-1">
        Пошук за назвою або штрихкодом
      </label>

      <div className="relative flex items-center">
        <input
          type="text"
          required
          placeholder="Назва (напр. Яблуко) або штрихкод (напр. 4820...)"
          value={value}
          onFocus={() => {
            if (searchResults.length > 0 || hasSearched) {
              setIsOpen(true);
            }
          }}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 pr-16"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {isSearching && (
            <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mr-1"></div>
          )}

          <button
            type="button"
            title="Сканувати штрихкод камерою"
            onClick={() => setIsScannerOpen(true)}
            className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Результати або СМС про відсутність */}
      {isOpen && hasSearched && !isSearching && (
        <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl z-20 overflow-hidden max-h-48 overflow-y-auto">
          {searchResults.length > 0 ? (
            searchResults.map((prod) => (
              <button
                key={prod.id || prod.name}
                type="button"
                onClick={() => {
                  onSelectProduct(prod);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs hover:bg-purple-50 transition flex justify-between border-b border-slate-50 last:border-0 items-center cursor-pointer"
              >
                <div className="flex flex-col">
                  <span className="font-semibold text-slate-700 flex items-center gap-1">
                    {prod.name}
                    {prod.isExternal && (
                      <span className="px-1.5 py-0.5 text-[10px] bg-purple-100 text-purple-600 rounded-md font-normal">
                        інтернет
                      </span>
                    )}
                  </span>
                  {prod.barcode && (
                    <span className="text-[10px] text-slate-400">
                      Штрихкод: {prod.barcode}
                    </span>
                  )}
                </div>
                <span className="text-slate-400 font-medium shrink-0 ml-2">
                  {prod.caloriesPer100g} ккал / 100г
                </span>
              </button>
            ))
          ) : (
            /* Повідомлення, якщо товар не знайдено */
            <div className="p-3 text-center">
              <p className="text-xs text-amber-700 font-medium bg-amber-50 p-2 rounded-xl border border-amber-100 mb-1">
                {isBarcode
                  ? `Штрихкод ${value} не знайдено в базі.`
                  : `Продукт "${value}" не знайдено.`}
              </p>
              <p className="text-[11px] text-slate-400">
                Заповніть КБЖВ нижче у формі, щоб додати його вручну.
              </p>
            </div>
          )}
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </div>
  );
}
