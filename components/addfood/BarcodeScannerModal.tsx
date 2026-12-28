"use client";

import { useEffect } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (decodedText: string) => void;
}

export function BarcodeScannerModal({
                                      isOpen,
                                      onClose,
                                      onScanSuccess,
                                    }: BarcodeScannerModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    // Ініціалізація сканера у блоці #reader
    const scanner = new Html5QrcodeScanner(
      "reader",
      {
        fps: 10,
        qrbox: { width: 250, height: 150 }, // Прямокутна рамка під штрихкоди
        aspectRatio: 1.0,
      },
      /* verbose= */ false
    );

    scanner.render(
      (decodedText) => {
        // Успішно зчитали штрихкод
        onScanSuccess(decodedText);
        scanner.clear();
        onClose();
      },
      (errorMessage) => {
        // Помилки сканування окремих кадрів можна ігнорувати
      }
    );

    return () => {
      scanner.clear().catch((err) => console.error("Error clearing scanner", err));
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-3xl p-5 w-full max-w-sm shadow-2xl relative flex flex-col items-center">
        <div className="flex justify-between items-center w-full mb-3">
          <h3 className="text-sm font-bold text-slate-700">Сканування штрихкоду</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
          >
            ✕
          </button>
        </div>

        {/* Контейнер камери */}
        <div id="reader" className="w-full overflow-hidden rounded-2xl border border-slate-100"></div>

        <p className="text-[11px] text-slate-400 mt-3 text-center">
          Наведіть камеру на штрихкод продукту
        </p>
      </div>
    </div>
  );
}
