from __future__ import annotations


PAIRS = {
    "light ink/surface": ("#142033", "#ffffff", 4.5),
    "light muted/surface": ("#5b6f85", "#ffffff", 4.5),
    "light blue/surface": ("#0673b5", "#ffffff", 4.5),
    "light blue/soft blue": ("#0673b5", "#edf8fe", 4.5),
    "light primary button": ("#ffffff", "#074d83", 4.5),
    "light urgent alert": ("#b4232c", "#fff1f1", 4.5),
    "light amber warning": ("#7a4508", "#fff7e6", 4.5),
    "light completed state": ("#18794e", "#d8f3e5", 4.5),
    "dark ink/surface": ("#f2f8ff", "#102438", 4.5),
    "dark muted/surface": ("#a9c0d5", "#102438", 4.5),
    "dark blue/surface": ("#70c7f4", "#102438", 4.5),
    "dark amber warning": ("#ffe2a7", "#30260f", 4.5),
    # Perfil de líquido: el campo de la muestra de sangre se marca sobre fondo ámbar.
    "light fluid blood legend": ("#0a6ba8", "#fdf6e8", 4.5),
    "light fluid blood chip": ("#7a4f0e", "#f0ddb4", 4.5),
    "dark fluid blood legend": ("#70c7f4", "#30260f", 4.5),
    "dark fluid blood chip": ("#ffe2a7", "#6b5121", 4.5),
    "focus indicator light": ("#0673b5", "#ffffff", 3.0),
    "focus indicator dark": ("#70c7f4", "#102438", 3.0),
}


def luminance(value: str) -> float:
    channels = [int(value[index:index + 2], 16) / 255 for index in (1, 3, 5)]
    channels = [channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4 for channel in channels]
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]


def contrast(first: str, second: str) -> float:
    high, low = sorted((luminance(first), luminance(second)), reverse=True)
    return (high + 0.05) / (low + 0.05)


def main() -> None:
    failures = []
    for name, (foreground, background, minimum) in PAIRS.items():
        ratio = contrast(foreground, background)
        print(f"{name}: {ratio:.2f}:1 (mínimo {minimum:.1f}:1)")
        if ratio < minimum:
            failures.append(name)
    if failures:
        raise SystemExit("Contraste insuficiente: " + ", ".join(failures))
    print("Resultado: contrastes definidos aprobados")


if __name__ == "__main__":
    main()
