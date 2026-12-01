/**
 * Glosario de trading con definiciones en español e inglés. El `term` va en
 * inglés, que es como se busca casi todo («stop loss», «drawdown», «profit
 * factor»). `nombreEs` solo existe donde quien busca en español usa su propia
 * palabra («apalancamiento», «riesgo de ruina»): el autocompletado de Google
 * lo confirmó término a término. La dirección no cambia: sale siempre de `term`.
 */

import { fmtNum } from "./format.ts";

/** Desde qué SQN la escala de Van Tharp llama «bueno» a un sistema: lo citan la ficha y su ampliación. */
export const SQN_BUENO = 2.5;

export type GlossaryCategory =
  | "basics"
  | "risk"
  | "psychology"
  | "metrics"
  | "execution";

export interface GlossaryTerm {
  /** En inglés; de él sale la dirección. */
  term: string;
  /** Nombre en la interfaz española, si se busca en español con otra palabra. */
  nombreEs?: string;
  /** Definición en español (una o dos frases). */
  es: string;
  /** Definición en inglés (una o dos frases). */
  en: string;
  category: GlossaryCategory;
}

export const GLOSSARY: GlossaryTerm[] = [
  {
    term: "Long",
    nombreEs: "Posición larga",
    es: "Posición comprada: ganas si el precio sube. Se abre comprando el activo con la expectativa de venderlo más caro.",
    en: "A bought position: you profit when price rises. Opened by buying the asset with the expectation of selling it higher.",
    category: "basics",
  },
  {
    term: "Short",
    nombreEs: "Venta en corto",
    es: "Posición vendida: ganas si el precio baja. Se abre vendiendo un activo prestado con la expectativa de recomprarlo más barato.",
    en: "A sold position: you profit when price falls. Opened by selling a borrowed asset with the expectation of buying it back cheaper.",
    category: "basics",
  },
  {
    term: "Setup",
    es: "Patrón o combinación de condiciones específicas y reproducibles que justifica entrar en una operación. Un buen setup tiene reglas claras de entrada, salida y gestión.",
    en: "A pattern or combination of specific, repeatable conditions that justifies entering a trade. A good setup has clear entry, exit and management rules.",
    category: "basics",
  },
  {
    term: "Breakout",
    es: "Movimiento de precio que rompe un nivel relevante de soporte o resistencia, suele interpretarse como el inicio de una nueva tendencia.",
    en: "A price movement that breaks a significant support or resistance level, often interpreted as the start of a new trend.",
    category: "basics",
  },
  {
    term: "Prop firm",
    es: "Empresa que aporta capital a traders que superan una evaluación. El trader opera con dinero de la firma y se reparte un porcentaje de los beneficios.",
    en: "A firm that provides capital to traders who pass an evaluation. The trader trades the firm’s money and shares a percentage of the profits.",
    category: "basics",
  },
  {
    term: "Track record",
    es: "Historial de resultados reales de un trader a lo largo del tiempo, operación a operación. Cuanto más largo y verificable es, más peso tiene como evidencia de una ventaja: unas pocas semanas buenas no lo son.",
    en: "A history of a trader’s real results over time, trade by trade. The longer and more verifiable it is, the more weight it carries as evidence of an edge: a few good weeks are not.",
    category: "basics",
  },
  {
    term: "Liquidity",
    nombreEs: "Liquidez",
    es: "Facilidad con la que un activo puede comprarse o venderse sin mover significativamente su precio. Los mercados líquidos tienen spreads estrechos y permiten entrar y salir con tamaño sin deslizamiento relevante.",
    en: "The ease with which an asset can be bought or sold without significantly moving its price. Liquid markets have tight spreads and let you enter and exit with size without meaningful slippage.",
    category: "basics",
  },
  {
    term: "Volatility",
    nombreEs: "Volatilidad",
    es: "Magnitud de las variaciones de precio de un activo durante un periodo. Alta volatilidad implica rangos amplios y más riesgo por operación; baja volatilidad, movimientos más contenidos y operaciones menores.",
    en: "The magnitude of an asset’s price fluctuations over a period. High volatility means wide ranges and more risk per trade; low volatility means smaller moves and smaller trades.",
    category: "basics",
  },
  {
    term: "Pullback",
    es: "Retroceso temporal del precio contra la tendencia principal antes de reanudar su dirección. Es uno de los setups más usados: entras a favor de tendencia en un punto donde el precio «descansa» y los stops quedan ajustados.",
    en: "A temporary price retracement against the prevailing trend before it resumes its direction. One of the most widely used setups: you enter with the trend at a point where price “rests” and stops stay tight.",
    category: "basics",
  },
  {
    term: "Reversal",
    es: "Cambio de dirección del precio en el que una tendencia alcista pasa a bajista (o viceversa). Requiere confirmación (vela de cierre, rotura de estructura) para distinguirlo de un simple pullback.",
    en: "A change in price direction where an uptrend flips to downtrend (or vice versa). Requires confirmation (closing candle, structure break) to distinguish it from a mere pullback.",
    category: "basics",
  },
  {
    term: "Trend",
    nombreEs: "Tendencia",
    es: "Dirección dominante del precio en un periodo: alcista (máximos y mínimos crecientes), bajista (decrecientes) o lateral. Muchas estrategias operan a su favor; si eso mejora tus resultados es algo que se comprueba en tu propio historial, no se da por hecho.",
    en: "The dominant price direction over a period: up (rising highs and lows), down (falling highs and lows), or sideways. Many strategies trade in its direction; whether that improves your results is something to check in your own history, not to assume.",
    category: "basics",
  },
  {
    term: "Range",
    es: "Zona donde el precio oscila entre un soporte y una resistencia claros sin tendencia definida. Se opera comprando el soporte y vendiendo la resistencia hasta que el rango se rompe.",
    en: "A zone where price oscillates between a clear support and resistance with no defined trend. Traded by buying support and selling resistance until the range breaks.",
    category: "basics",
  },
  {
    term: "Edge",
    es: "Ventaja estadística demostrable: una estrategia con expectancy positiva sostenida en el tiempo y en distintos regímenes de mercado. Sin edge, el resultado lo decide el azar menos los costes; con edge, la ventaja solo aflora con muestra suficiente y un riesgo que permita aguantar la varianza.",
    en: "A demonstrable statistical advantage: a strategy with sustained positive expectancy over time and across market regimes. Without an edge, results are chance minus costs; with one, the advantage only shows with a large enough sample and risk small enough to survive the variance.",
    category: "basics",
  },

  {
    term: "Stop loss",
    es: "Orden que cierra una posición automáticamente cuando el precio alcanza un nivel predeterminado, limitando la pérdida máxima por operación. Es la herramienta principal del control de riesgo.",
    en: "An order that automatically closes a position when price reaches a predetermined level, capping the maximum loss per trade. It is the primary risk-control tool.",
    category: "risk",
  },
  {
    term: "Drawdown",
    es: "Caída del capital desde un máximo histórico hasta el siguiente mínimo. Se mide en valor absoluto o porcentual, y es el indicador clave del riesgo real asumido.",
    en: "The decline in capital from a historical peak to the subsequent trough. Measured in absolute or percentage terms, it is the key indicator of real risk taken.",
    category: "risk",
  },
  {
    term: "Risk of ruin",
    nombreEs: "Riesgo de ruina",
    es: "Probabilidad de que las pérdidas lleven la cuenta hasta el nivel que das por quiebra —\u2060todo el capital o, como en las calculadoras de esta web, la mitad\u2060— con un riesgo fijo por operación. Crece exponencialmente con el riesgo por operación.",
    en: "The probability that losses take the account down to the level you count as ruin (the whole balance or, as in this site’s calculators, half of it) with a fixed risk per trade. It grows exponentially with risk per trade.",
    category: "risk",
  },
  {
    term: "Position sizing",
    nombreEs: "Tamaño de posición",
    es: "Regla que determina cuántas unidades o cuánto capital arriesgar en cada operación. Es el motor del control de riesgo: limita lo que puede costar cada operación y hace mucho menos probable que una racha de pérdidas hunda la cuenta.",
    en: "The rule that determines how many units or how much capital to risk on each trade. It is the engine of risk control: it caps what each trade can cost and makes it far less likely that a losing streak sinks the account.",
    category: "risk",
  },
  {
    term: "Risk-reward ratio",
    nombreEs: "Relación riesgo-beneficio",
    es: "Relación entre el beneficio objetivo de una operación y la pérdida máxima aceptada (el riesgo). Un ratio 1:3 significa arriesgar 1 para ganar 3; permite ser rentable incluso con un win rate bajo.",
    en: "The relationship between a trade’s target profit and the maximum accepted loss (the risk). A 1:3 ratio means risking 1 to make 3; it lets you stay profitable even with a low win rate.",
    category: "risk",
  },
  {
    term: "Kelly criterion",
    nombreEs: "Criterio de Kelly",
    es: "Fórmula matemática que calcula la fracción óptima del capital a arriesgar por operación a partir del win rate y el payoff. En la práctica se usa una fracción (medio Kelly o cuarto de Kelly) para reducir la varianza.",
    en: "A mathematical formula that calculates the optimal fraction of capital to risk per trade based on win rate and payoff. In practice a fraction (half Kelly or quarter Kelly) is used to reduce variance.",
    category: "risk",
  },
  {
    term: "Margin",
    nombreEs: "Margen",
    es: "Colateral que el bróker retiene para cubrir la posición apalancada. Si el capital cae por debajo del margen de mantenimiento, el bróker emite un margin call o cierra posiciones automáticamente.",
    en: "Collateral the broker holds to cover a leveraged position. If equity falls below the maintenance margin, the broker issues a margin call or auto-liquidates positions.",
    category: "risk",
  },
  {
    term: "Max drawdown",
    nombreEs: "Drawdown máximo",
    es: "Mayor caída porcentual del capital desde un máximo histórico hasta el mínimo siguiente dentro de un periodo. Es de las métricas que mejor reflejan lo que cuesta aguantar una estrategia, en dinero y en temple.",
    en: "The largest percentage drop in equity from a historical peak to the subsequent trough within a period. It is among the metrics that best reflect what it takes to stick with a strategy, in money and in nerve.",
    category: "risk",
  },

  {
    term: "FOMO",
    es: "Miedo a perder una oportunidad (Fear Of Missing Out). Empuja a entrar tarde en operaciones que ya se han movido, normalmente justo antes de reversiones.",
    en: "Fear of missing out. It pushes you to enter late into trades that have already moved, usually right before reversals.",
    category: "psychology",
  },
  {
    term: "Revenge trading",
    es: "Operar de forma impulsiva y con tamaño excesivo para recuperar una pérdida reciente. Casi siempre amplifica la pérdida inicial y rompe el plan de riesgo.",
    en: "Trading impulsively and with excessive size to recover a recent loss. It almost always amplifies the initial loss and breaks the risk plan.",
    category: "psychology",
  },
  {
    term: "Tilt",
    es: "Estado emocional tras una pérdida o racha perdedora en el que el juicio se nubla y el trader abandona su plan. Suele llevar a sobreoperar, aumentar tamaño y forzar entradas. La mejor defensa es parar y desconectar.",
    en: "An emotional state after a loss or losing streak where judgement clouds and the trader abandons their plan. Usually leads to overtrading, increased size and forced entries. The best defence is to stop and disconnect.",
    category: "psychology",
  },
  {
    term: "Discipline",
    nombreEs: "Disciplina",
    es: "Capacidad de seguir el plan de trading de forma consistente: entrar solo en setups definidos, respetar el stop y el objetivo, y no operar fuera del horario planificado. Sin ella, las métricas miden impulsos y no la estrategia.",
    en: "The ability to follow the trading plan consistently: entering only defined setups, respecting the stop and target, and not trading outside the planned hours. Without it, the metrics measure impulses, not the strategy.",
    category: "psychology",
  },

  {
    term: "Expectancy",
    nombreEs: "Esperanza matemática",
    es: "La esperanza matemática de tu sistema: beneficio o pérdida promedio esperado por operación, considerando win rate y payoff. Indica cuánto ganas (o pierdes) por cada dólar arriesgado a largo plazo.",
    en: "The average profit or loss expected per trade, factoring in win rate and payoff. It indicates how much you gain (or lose) per dollar risked over the long run.",
    category: "metrics",
  },
  {
    term: "Profit factor",
    es: "Cociente entre el beneficio bruto de las operaciones ganadoras y la pérdida bruta de las perdedoras. Por encima de 1 la estrategia gana dinero; como referencia habitual, 1,5 se considera sólido y 2 muy bueno, siempre con una muestra suficiente.",
    en: "The ratio of gross profit from winning trades to gross loss from losing trades. Above 1 the strategy makes money; as a common rule of thumb, 1.5 is considered solid and 2 very good, always with a large enough sample.",
    category: "metrics",
  },
  {
    term: "Sharpe ratio",
    nombreEs: "Ratio de Sharpe",
    es: "Mide el rendimiento ajustado al riesgo: el exceso de rentabilidad sobre el activo libre de riesgo dividido por la volatilidad de los retornos. Penaliza la variabilidad, no la dirección.",
    en: "Measures risk-adjusted return: the excess return over the risk-free asset divided by the volatility of returns. It penalises variability, not direction.",
    category: "metrics",
  },
  {
    term: "Sortino ratio",
    nombreEs: "Ratio de Sortino",
    es: "Variante del Sharpe que solo penaliza la volatilidad a la baja (pérdidas). Refleja mejor cómo un trader gestiona el riesgo real, ignorando las subidas positivas.",
    en: "A Sharpe variant that only penalises downside volatility (losses). It better reflects how a trader manages real risk, ignoring positive upside.",
    category: "metrics",
  },
  {
    term: "Calmar ratio",
    nombreEs: "Ratio de Calmar",
    es: "Cociente entre la rentabilidad anualizada y el drawdown máximo. Resume en un solo número la relación entre lo que ganas y lo que sufres en el peor momento.",
    en: "The ratio of annualised return to maximum drawdown. It summarises in a single number the relationship between what you earn and what you suffer at the worst moment.",
    category: "metrics",
  },
  {
    term: "R-multiple",
    es: "Resultado de una operación expresado en múltiplos del riesgo inicial (R). +2R significa ganar el doble de lo arriesgado; −1R es perder justo el stop. Permite comparar operaciones de cualquier tamaño.",
    en: "A trade’s result expressed as multiples of initial risk (R). +2R means winning twice what was risked; −1R is losing exactly the stop. It lets you compare trades of any size.",
    category: "metrics",
  },
  {
    term: "Win rate",
    nombreEs: "Tasa de acierto",
    es: "Porcentaje de operaciones ganadoras sobre el total. Es engañoso por sí solo: un 70\u00a0% de aciertos con payoff 0,4 pierde dinero; un 35\u00a0% con payoff 3 gana.",
    en: "The percentage of winning trades out of the total. Misleading on its own: a 70% win rate with a 0.4 payoff loses money; 35% with a 3 payoff wins.",
    category: "metrics",
  },
  {
    term: "Payoff",
    es: "Cociente entre el beneficio medio de las operaciones ganadoras y la pérdida media de las perdedoras. Indica cuánto ganas cuando aciertas frente a cuánto pierdes cuando fallas.",
    en: "The ratio of the average profit on winning trades to the average loss on losing trades. It indicates how much you win when right versus how much you lose when wrong.",
    category: "metrics",
  },
  {
    term: "Monte Carlo",
    es: "Simulación que reordena aleatoriamente la secuencia histórica de tus operaciones miles de veces para estimar el rango probable de drawdowns y rentabilidades futuras. Revela la cola de riesgo.",
    en: "A simulation that randomly reorders the historical sequence of your trades thousands of times to estimate the probable range of future drawdowns and returns. It reveals the risk tail.",
    category: "metrics",
  },
  {
    term: "Backtesting",
    es: "Probar una estrategia sobre datos históricos para medir su rentabilidad y riesgo antes de arriesgar capital real. Útil solo si se evita el curve fitting y se valida después con forward testing.",
    en: "Testing a strategy on historical data to measure its profitability and risk before risking real capital. Only useful if curve fitting is avoided and it is later validated with forward testing.",
    category: "metrics",
  },
  {
    term: "Forward testing",
    es: "Validación de una estrategia en tiempo real (cuenta demo o tamaño mínimo) durante un periodo significativo. Confirma que el backtest no sobreajustó y que la estrategia sobrevive a condiciones de mercado no vistas.",
    en: "Validating a strategy in real time (demo account or minimum size) over a meaningful period. Confirms the backtest wasn’t overfit and that the strategy survives unseen market conditions.",
    category: "metrics",
  },
  {
    term: "Curve fitting",
    es: "Sobreajuste de una estrategia a los datos históricos: tantos parámetros que el backtest parece perfecto pero la estrategia falla en tiempo real. Cuantos más grados de libertad, mayor el riesgo de curve fitting.",
    en: "Overfitting a strategy to historical data: so many parameters that the backtest looks perfect but the strategy fails in real time. The more degrees of freedom, the higher the curve-fitting risk.",
    category: "metrics",
  },
  {
    term: "CAGR",
    es: "Tasa de crecimiento anual compuesta (Compound Annual Growth Rate). Expresa la rentabilidad media anualizada que equivaldría al crecimiento total observado. Permite comparar estrategias con horizontes distintos.",
    en: "Compound Annual Growth Rate. Expresses the annualised average return equivalent to the observed total growth. Lets you compare strategies with different horizons.",
    category: "metrics",
  },

  {
    term: "Take profit",
    es: "Orden que cierra una posición automáticamente cuando se alcanza un objetivo de beneficio prefijado. Permite salir de la operación sin requerir tu atención constante.",
    en: "An order that automatically closes a position when a preset profit target is reached. It lets you exit the trade without requiring constant attention.",
    category: "execution",
  },
  {
    term: "MAE (Maximum Adverse Excursion)",
    es: "Máxima distancia en contra que recorrió el precio antes de cerrar la operación. Útil para auditar si tus stops son demasiado anchos o demasiado estrechos.",
    en: "The maximum adverse distance the price travelled before the trade closed. Useful for auditing whether your stops are too wide or too tight.",
    category: "execution",
  },
  {
    term: "MFE (Maximum Favorable Excursion)",
    es: "Máxima distancia a favor que recorrió el precio antes de cerrar la operación. Útil para auditar si tus objetivos son demasiado conservadores o demasiado ambiciosos.",
    en: "The maximum favourable distance the price travelled before the trade closed. Useful for auditing whether your targets are too conservative or too ambitious.",
    category: "execution",
  },
  {
    term: "Spread",
    es: "Diferencia entre el mejor precio de compra (bid) y el mejor precio de venta (ask) en el libro de órdenes. Es un coste implícito de cada operación: cuanto más estrecho, más barato entrar y salir.",
    en: "The difference between the best bid and the best ask in the order book. It is an implicit cost of every trade: the tighter it is, the cheaper it is to enter and exit.",
    category: "execution",
  },
  {
    term: "Slippage",
    nombreEs: "Deslizamiento",
    es: "Diferencia entre el precio esperado de una orden y el precio al que realmente se ejecuta. Ocurre en mercados volátiles o ilíquidos y aumenta el coste real de operar más allá del spread.",
    en: "The difference between the expected price of an order and the price at which it actually fills. It occurs in volatile or illiquid markets and raises the real cost of trading beyond the spread.",
    category: "execution",
  },
  {
    term: "Limit order",
    nombreEs: "Orden limitada",
    es: "Orden que especifica el precio exacto al que estás dispuesto a comprar o vender. Garantiza el precio pero no la ejecución: si el mercado no llega a tu nivel, la orden queda abierta.",
    en: "An order specifying the exact price at which you’re willing to buy or sell. Guarantees the price but not the fill: if the market never reaches your level, the order stays open.",
    category: "execution",
  },
  {
    term: "Market order",
    nombreEs: "Orden a mercado",
    es: "Orden que se ejecuta inmediatamente al mejor precio disponible. Garantiza la ejecución pero no el precio: en mercados poco líquidos puede sufrir un deslizamiento notable.",
    en: "An order that fills immediately at the best available price. Guarantees the fill but not the price: in illiquid markets it can suffer significant slippage.",
    category: "execution",
  },
  {
    term: "Leverage",
    nombreEs: "Apalancamiento",
    es: "Relación entre el tamaño de la posición y el capital depositado. Un apalancamiento 10:1 mueve 10 $ por cada 1 $ de margen: multiplica ganancias y pérdidas por igual y amplifica el riesgo de ruina.",
    en: "The ratio between position size and deposited capital. 10:1 leverage moves $10 for every $1 of margin: it multiplies gains and losses equally and amplifies the risk of ruin.",
    category: "execution",
  },
  {
    term: "Margin call",
    es: "Aviso del bróker cuando el capital de la cuenta cae por debajo del margen de mantenimiento. Si no se depositan más fondos, el bróker cierra posiciones automáticamente para limitar su propio riesgo.",
    en: "A broker warning when account equity falls below the maintenance margin. If no additional funds are deposited, the broker auto-liquidates positions to limit its own risk.",
    category: "execution",
  },
  {
    term: "London session",
    nombreEs: "Sesión de Londres",
    es: "Sesión europea: de 08:00 a 16:30, hora de Londres. Junto con Nueva York concentra buena parte del volumen de divisas, y es especialmente activa en índices europeos (DAX, FTSE).",
    en: "European session: 08:00 to 16:30, London time. Together with New York it carries much of the FX volume, and it is especially active in European indices (DAX, FTSE).",
    category: "execution",
  },
  {
    term: "NY session",
    nombreEs: "Sesión de Nueva York",
    es: "Sesión americana: de 09:30 a 16:00, hora de Nueva York. Coincide con Londres hasta las 11:30 de Nueva York, una ventana que suele concentrar mucho del movimiento del día en ES, NQ y EURUSD.",
    en: "American session: 09:30 to 16:00, New York time. It overlaps with London until 11:30 New York time, a window that often carries much of the day’s movement in ES, NQ and EURUSD.",
    category: "execution",
  },
  {
    term: "Asia session",
    nombreEs: "Sesión asiática",
    es: "Sesión asiática: de 08:00 a 17:00, hora de Tokio. Menos volatilidad y volumen que Londres o Nueva York; a menudo marca el rango nocturno que se pone a prueba en la apertura de Londres.",
    en: "Asian session: 08:00 to 17:00, Tokyo time. Less volatility and volume than London or New York; it often sets the overnight range that gets tested at the London open.",
    category: "execution",
  },
  {
    term: "Kill zone",
    es: "Ventana dentro de una sesión en la que los setups de un trader han funcionado mejor en su historial (p. ej. la apertura de Londres, de 08:00 a 11:00 hora de Londres, o la de Nueva York, de 09:30 a 11:30 hora de Nueva York). Si filtrar por ella mejora tu expectancy se comprueba con tus propias operaciones.",
    en: "A window within a session where a trader’s setups have worked best in their history (e.g. the London open, 08:00 to 11:00 London time, or the New York open, 09:30 to 11:30 New York time). Whether filtering by it improves your expectancy is checked against your own trades.",
    category: "execution",
  },
  {
    term: "SQN (System Quality Number)",
    es: `Índice de Van Tharp que mide la calidad estadística de un sistema: SQN = √N × (expectancy en R / desviación estándar de R). En su escala, a partir de ${fmtNum(SQN_BUENO, "es", 1)} es bueno y de 3 en adelante, excelente.`,
    en: `Van Tharp metric assessing statistical system quality: SQN = √N × (expectancy in R / standard deviation of R). On his scale, ${fmtNum(SQN_BUENO, "en", 1)} and up is good and 3 and up is excellent.`,
    category: "metrics",
  },
  {
    term: "Ulcer index",
    es: "Medida cuadrática de la profundidad y duración del drawdown sobre la curva de capital de Peter Martin. Pondera las caídas prolongadas de forma más severa que la volatilidad ordinaria.",
    en: "Peter Martin’s quadratic measure of drawdown depth and duration on the equity curve. Penalises protracted drawdowns more heavily than ordinary volatility.",
    category: "risk",
  },
  {
    term: "Drawdown skewness",
    es: "Asimetría estadística de la serie de drawdowns. Cuantifica si las caídas tienden a ser simétricas o si existe propensión a colas pesadas de pérdidas agudas.",
    en: "Statistical asymmetry of the drawdown series. Quantifies whether dips are symmetric or prone to fat-tailed acute drawdown events.",
    category: "risk",
  },
  {
    term: "Gain-to-pain ratio",
    es: "Métrica de Jack Schwager que divide la suma de todos los rendimientos netos entre el valor absoluto de la suma de pérdidas. Mide el retorno generado por cada unidad de dolor soportado.",
    en: "Jack Schwager’s ratio dividing the sum of all net profits by the absolute sum of all losses. Measures total return generated per unit of downside pain endured.",
    category: "metrics",
  },
  {
    term: "Wald-Wolfowitz runs test",
    es: "Test no paramétrico de rachas que evalúa si la secuencia de operaciones ganadoras y perdedoras es aleatoria e independiente (i.i.d.) o si exhibe clustering o alternancia artificial.",
    en: "Non-parametric runs test evaluating whether the sequence of wins and losses is random and independent (i.i.d.) or exhibits clustering or excessive alternation.",
    category: "metrics",
  },
  {
    term: "Wilson score interval",
    es: "Intervalo de confianza asimétrico para proporciones binomiales (win rate). Proporciona límites superior e inferior robustos con muestras pequeñas sin distorsión cerca de los extremos.",
    en: "Asymmetric confidence interval for binomial proportions (win rate). Yields robust lower and upper bounds on small samples without extreme boundary distortions.",
    category: "metrics",
  },
];

/** Metadatos de categoría: id, rótulo en español e inglés y variante de acento de la etiqueta. */
export const GLOSSARY_CATEGORIES: {
  id: GlossaryCategory | "all";
  es: string;
  en: string;
}[] = [
  { id: "all", es: "Todas", en: "All" },
  { id: "basics", es: "Fundamentos", en: "Basics" },
  { id: "risk", es: "Riesgo", en: "Risk" },
  { id: "metrics", es: "Métricas", en: "Metrics" },
  { id: "execution", es: "Ejecución", en: "Execution" },
  { id: "psychology", es: "Psicología", en: "Psychology" },
];
