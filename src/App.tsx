import React, { useState, useEffect } from "react";
import { 
  Calculator, 
  TrendingDown, 
  TrendingUp, 
  RefreshCw, 
  Info, 
  ArrowRightLeft, 
  DollarSign, 
  History, 
  HelpCircle, 
  Plus, 
  Trash2, 
  FileSpreadsheet, 
  Download, 
  CheckCircle2, 
  Coins, 
  Building,
  MapPin,
  Sparkles,
  Calendar,
  MessageSquare,
  Copy,
  Lock,
  Unlock,
  KeyRound
} from "lucide-react";

// Types for transaction history
interface Transaction {
  id: string;
  timestamp: string;
  currency: string;
  city: string;
  series: string;
  operation: string;
  baseRate: number;
  adjustment: number;
  finalRate: number;
  quantity: number;
  sumRub: number;
  ruleText: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"calculator" | "rules" | "history">("calculator");
  
  // States for calculator inputs (using strings for natural typing and erasing)
  const [currency, setCurrency] = useState<string>("Доллар");
  const [city, setCity] = useState<string>("СПБ");
  const [series, setSeries] = useState<string>("Старая");
  const [operation, setOperation] = useState<string>("Клиент продает валюту");
  
  const [baseRateInput, setBaseRateInput] = useState<string>("92.50");
  const [quantityInput, setQuantityInput] = useState<string>("5000");
  const [lastEdited, setLastEdited] = useState<"quantity" | "rubles">("quantity");
  const [sumRubInput, setSumRubInput] = useState<string>("");

  // Admin Mode State
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [showAdminLogin, setShowAdminLogin] = useState<boolean>(false);
  const [adminPassword, setAdminPassword] = useState<string>("");

  // Notifications
  const [notification, setNotification] = useState<{ message: string; type: "success" | "info" } | null>(null);

  // Parse numerical inputs safely, defaulting to 0 if empty/invalid
  const baseRate = parseFloat(baseRateInput) || 0;

  // Saved transactions list
  const [history, setHistory] = useState<Transaction[]>([]);

  // Clock
  const [currentTime, setCurrentTime] = useState<string>("");

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("exchange_history");
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Ошибка загрузки истории:", e);
    }

    // Tick-tock clock
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Save history helper
  const saveHistory = (newHistory: Transaction[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem("exchange_history", JSON.stringify(newHistory));
    } catch (e) {
      console.error("Ошибка сохранения истории:", e);
    }
  };

  // Rule configuration
  const CONFIG_ADJUSTMENTS = {
    "Доллар": {
      "Клиент продает валюту": {
        "Все города кроме СПБ": { "Старая": 0.00, "Новая": 1.90 },
        "СПБ": { "Старая": 0.00, "Новая": 0.90 }
      },
      "Клиент покупает валюту": {
        "Все города кроме СПБ": { "Старая": 1.90, "Новая": 1.90 },
        "СПБ": { "Старая": 1.90, "Новая": 1.90 }
      }
    },
    "Евро": {
      "Клиент продает валюту": {
        "Все города кроме СПБ": { "Старая": 0.00, "Новая": 0.90 },
        "СПБ": { "Старая": 0.00, "Новая": 0.90 }
      },
      "Клиент покупает валюту": {
        "Все города кроме СПБ": { "Старая": 0.90, "Новая": 1.90 },
        "СПБ": { "Старая": 1.90, "Новая": 1.90 }
      }
    },
    "Дирхам": {
      "Клиент продает валюту": { "Старая": 0.00, "Новая": 0.90 },
      "Клиент покупает валюту": { "Старая": 0.90, "Новая": 0.90 }
    }
  };

  // Dynamic calculations based on state variables
  let adjustment = 0;
  let ruleText = "";

  if (currency === "Дирхам") {
    const curConfig = CONFIG_ADJUSTMENTS["Дирхам"];
    const opConfig = curConfig[operation as keyof typeof curConfig];
    adjustment = opConfig[series as keyof typeof opConfig];
    const sign = adjustment >= 0 ? "+" : "";
    ruleText = `Дирхам • ${operation === "Клиент покупает валюту" ? "Покупка" : "Продажа"} • ${series === "Старая" ? "Старая серия (с 1982 г.)" : "Новая серия"}: корректировка ${sign}${adjustment.toFixed(2)}`;
  } else if (currency === "Доллар" || currency === "Евро") {
    const curConfig = CONFIG_ADJUSTMENTS[currency as keyof typeof CONFIG_ADJUSTMENTS];
    const cityConfig = curConfig[operation as keyof typeof curConfig];
    const selectedCityConfig = cityConfig[city as keyof typeof cityConfig];

    if (selectedCityConfig) {
      adjustment = selectedCityConfig[series as keyof typeof selectedCityConfig];
      const sign = adjustment >= 0 ? "+" : "";
      ruleText = `${currency} • ${operation === "Клиент покупает валюту" ? "Покупка" : "Продажа"} • ${city} • ${series} серия: корректировка ${sign}${adjustment.toFixed(2)}`;
    } else {
      ruleText = "Правило корректировки не найдено";
    }
  }

  const finalRate = baseRate + adjustment;

  let quantity = 0;
  let sumRub = 0;

  if (lastEdited === "quantity") {
    quantity = parseFloat(quantityInput) || 0;
    sumRub = quantity * finalRate;
  } else {
    sumRub = parseFloat(sumRubInput) || 0;
    quantity = finalRate > 0 ? sumRub / finalRate : 0;
  }

  // Add notification helper
  const showNotification = (message: string, type: "success" | "info" = "success") => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Dynamic speech generator for the cashier/operator
  const getOperatorScript = () => {
    if (quantity <= 0) {
      return "Укажите количество валюты в поле ввода, чтобы сформировать готовую фразу для клиента.";
    }

    const qtyFormatted = quantity.toLocaleString("ru-RU");
    const rateFormatted = finalRate.toFixed(2);
    const sumFormatted = sumRub.toLocaleString("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

    if (operation === "Клиент продает валюту") {
      // Bank buys from client
      if (currency === "Доллар") {
        if (series === "Новая") {
          return `«Мы готовы выкупить у вас ${qtyFormatted} USD новой серии. Курс покупки с учетом наценки за новую серию (+${adjustment.toFixed(2)} ₽) составит ${rateFormatted} ₽ за доллар. Всего к выплате вам: ${sumFormatted} ₽.»`;
        } else {
          return `«Мы готовы выкупить у вас ${qtyFormatted} USD старой серии по стандартному курсу ${rateFormatted} ₽ за доллар. Всего к выплате вам: ${sumFormatted} ₽.»`;
        }
      } else if (currency === "Евро") {
        if (series === "Новая") {
          return `«Мы готовы купить у вас ${qtyFormatted} EUR новой серии. Курс покупки с учетом наценки (+${adjustment.toFixed(2)} ₽) составит ${rateFormatted} ₽ за евро. Всего к выплате вам: ${sumFormatted} ₽.»`;
        } else {
          return `«Мы готовы купить у вас ${qtyFormatted} EUR старой серии по стандартному курсу ${rateFormatted} ₽ за евро. Всего к выплате вам: ${sumFormatted} ₽.»`;
        }
      } else { // Дирхам
        if (series === "Новая") {
          return `«Мы готовы выкупить ваши полимерные дирхамы в количестве ${qtyFormatted} AED по курсу ${rateFormatted} ₽. Всего к выплате: ${sumFormatted} ₽.»`;
        } else {
          return `«Мы готовы выкупить ваши бумажные дирхамы в количестве ${qtyFormatted} AED по курсу ${rateFormatted} ₽. Всего к выплате: ${sumFormatted} ₽.»`;
        }
      }
    } else {
      // Bank sells to client (client buys from bank)
      if (currency === "Доллар") {
        return `«Мы готовы продать вам ${qtyFormatted} USD по курсу ${rateFormatted} ₽. Общая сумма к оплате составит ${sumFormatted} ₽.»`;
      } else if (currency === "Евро") {
        return `«Мы готовы продать вам ${qtyFormatted} EUR по курсу ${rateFormatted} ₽. Общая сумма к оплате составит ${sumFormatted} ₽.»`;
      } else { // Дирхам
        return `«Мы готовы продать вам ${qtyFormatted} AED по курсу ${rateFormatted} ₽. Общая сумма к оплате составит ${sumFormatted} ₽.»`;
      }
    }
  };

  // Helper for cleaner numeric typing without stuck 0s
  const cleanNumericValue = (val: string, allowDecimal = true) => {
    // convert comma to dot for parsing
    let clean = val.replace(/,/g, '.');

    // strip invalid characters
    clean = allowDecimal 
      ? clean.replace(/[^0-9.]/g, '') 
      : clean.replace(/[^0-9]/g, '');
    
    // handle multiple dots
    if (allowDecimal) {
      const parts = clean.split('.');
      if (parts.length > 2) {
        clean = parts[0] + '.' + parts.slice(1).join('');
      }
    }

    // handle leading zeros: if it starts with '0' followed by other digits, strip the leading '0'
    if (clean.length > 1 && clean.startsWith('0') && clean[1] !== '.') {
      clean = clean.replace(/^0+/, '');
      if (clean === '' || clean.startsWith('.')) {
        clean = '0' + clean;
      }
    }

    return clean;
  };

  // Form input focusing handler (instantly selects all characters for easy overtyping)
  const handleFocus = (event: React.FocusEvent<HTMLInputElement> | React.MouseEvent<HTMLInputElement>) => {
    (event.target as HTMLInputElement).select();
  };

  // Save current operation to history logs
  const registerTransaction = () => {
    if (quantity <= 0) {
      showNotification("Укажите количество валюты для проведения операции", "info");
      return;
    }
    if (baseRate <= 0) {
      showNotification("Укажите корректный базовый курс", "info");
      return;
    }

    const newTx: Transaction = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString("ru-RU"),
      currency,
      city: currency === "Дирхам" ? "—" : city,
      series: currency === "Дирхам" ? "—" : series,
      operation,
      baseRate,
      adjustment,
      finalRate,
      quantity,
      sumRub,
      ruleText
    };

    saveHistory([newTx, ...history]);
    
    showNotification("Сделка успешно зарегистрирована в истории!");
  };

  const deleteTransaction = (id: string) => {
    const updated = history.filter(item => item.id !== id);
    saveHistory(updated);
    showNotification("Запись удалена", "info");
  };

  const clearHistory = () => {
    if (window.confirm("Вы уверены, что хотите полностью очистить историю операций?")) {
      saveHistory([]);
      showNotification("История очищена", "info");
    }
  };

  // Number formatters
  const formatNum = (num: number, withRub = false) => {
    const formatted = num.toLocaleString("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return withRub ? `${formatted} ₽` : formatted;
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === "admin123" || adminPassword === "камком") {
      setIsAdmin(true);
      setShowAdminLogin(false);
      setAdminPassword("");
      showNotification("Режим администратора активирован. Теперь вы можете менять базовый курс.", "success");
    } else {
      showNotification("Неверный пароль", "info");
    }
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    showNotification("Режим администратора отключен.", "info");
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 font-sans p-3 md:p-6 flex flex-col justify-between selection:bg-slate-200">
      
      {/* Container Card */}
      <div className="max-w-7xl mx-auto w-full bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 md:p-8 flex-1 flex flex-col">
        
        {/* Header Block */}
        <header className="mb-8 flex flex-col lg:flex-row justify-between items-start lg:items-end border-b border-slate-100 pb-6 gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide border border-emerald-200/60 uppercase">
                Режим: Standalone
              </span>
              <span className="text-slate-300 font-light">|</span>
              <span className="text-slate-400 text-xs font-mono flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                СИНХРОНИЗАЦИЯ: ОФФЛАЙН (LOCAL)
              </span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-800 uppercase flex items-center gap-2.5">
              <Coins className="text-emerald-500 h-8 w-8" />
              Камкомбанк • Валютный калькулятор
            </h1>
            <p className="text-slate-500 font-medium uppercase text-[11px] tracking-widest mt-1">
              Профессиональный калькулятор курсовых корректировок для операторов
            </p>
          </div>
          
          {/* Main Top Navigation Tabs */}
          <div className="flex bg-slate-100 p-1 rounded-xl self-stretch lg:self-auto border border-slate-200/50">
            <button
              onClick={() => setActiveTab("calculator")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all flex-1 lg:flex-none ${
                activeTab === "calculator"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <Calculator size={16} />
              <span>Терминал</span>
            </button>
            <button
              onClick={() => setActiveTab("rules")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all flex-1 lg:flex-none ${
                activeTab === "rules"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <FileSpreadsheet size={16} />
              <span>Сетка правил</span>
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all flex-1 lg:flex-none relative ${
                activeTab === "history"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <History size={16} />
              <span>История</span>
              {history.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                  {history.length}
                </span>
              )}
            </button>
            <button
              onClick={() => isAdmin ? handleAdminLogout() : setShowAdminLogin(true)}
              className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs md:text-sm font-bold rounded-lg transition-all text-slate-400 hover:text-slate-900 hover:bg-white/50"
              title={isAdmin ? "Выйти из режима администратора" : "Режим администратора"}
            >
              {isAdmin ? <Unlock size={16} className="text-emerald-500" /> : <Lock size={16} />}
            </button>
          </div>
        </header>

        {/* Admin Login Modal */}
        {showAdminLogin && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              <div className="p-6">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-600">
                  <KeyRound size={24} />
                </div>
                <h3 className="text-lg font-black text-slate-900 mb-1">Режим администратора</h3>
                <p className="text-sm text-slate-500 mb-6">Введите пароль для изменения базового курса</p>
                <form onSubmit={handleAdminLogin}>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-mono text-lg outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all text-slate-900 mb-4"
                    placeholder="Пароль"
                    autoFocus
                  />
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdminLogin(false);
                        setAdminPassword("");
                      }}
                      className="flex-1 px-4 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                    >
                      Отмена
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2.5 rounded-xl font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
                    >
                      Войти
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Global Floating Notifications */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white border border-slate-800 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
            <CheckCircle2 size={18} className="text-emerald-400" />
            <span className="text-xs font-semibold">{notification.message}</span>
          </div>
        )}

        {/* =========================================================================
           TAB 1: TERMINAL / CALCULATOR
           ========================================================================= */}
        {activeTab === "calculator" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 flex-1 items-stretch">
            
            {/* Left Column: Input Forms */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Parameters Card */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm">
                <h2 className="text-xs font-black text-slate-400 uppercase mb-5 tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-3 bg-emerald-500 rounded-sm"></span>
                  Параметры сделки
                </h2>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                  
                  {/* Currency Selection */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Валюта</label>
                    <div className="relative">
                      <select
                        value={currency}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCurrency(val);
                          // Automatic rate presets to speed up cashier flow
                          if (val === "Доллар") setBaseRateInput("92.50");
                          else if (val === "Евро") setBaseRateInput("101.20");
                          else if (val === "Дирхам") setBaseRateInput("25.30");
                        }}
                        className="w-full border-b-2 border-slate-200 hover:border-slate-400 focus:border-slate-900 py-2.5 text-lg font-bold text-slate-800 bg-transparent outline-none transition-colors cursor-pointer appearance-none"
                      >
                        <option value="Доллар">Доллар США (USD)</option>
                        <option value="Евро">Евро (EUR)</option>
                        <option value="Дирхам">Дирхам ОАЭ (AED)</option>
                      </select>
                      <div className="absolute right-2 top-3.5 pointer-events-none text-slate-400">▼</div>
                    </div>
                  </div>

                  {/* Operation Type */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">Направление</label>
                    <div className="relative">
                      <select
                        value={operation}
                        onChange={(e) => setOperation(e.target.value)}
                        className={`w-full border-b-2 py-2.5 text-lg font-bold bg-transparent outline-none transition-colors cursor-pointer appearance-none ${
                          operation === "Клиент продает валюту" 
                             ? "border-rose-200 text-rose-700 focus:border-rose-600" 
                             : "border-emerald-200 text-emerald-700 focus:border-emerald-600"
                        }`}
                      >
                        <option value="Клиент продает валюту">Продажа (клиент продает банку)</option>
                        <option value="Клиент покупает валюту">Покупка (клиент покупает у банка)</option>
                      </select>
                      <div className="absolute right-2 top-3.5 pointer-events-none text-slate-400">▼</div>
                    </div>
                  </div>

                  {/* City Selection (Disabled for AED) */}
                  <div className="space-y-2">
                    <label className={`block text-xs font-bold uppercase tracking-wider ${currency === "Дирхам" ? "text-slate-300" : "text-slate-600"}`}>
                      Город проведения
                    </label>
                    <div className="relative">
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        disabled={currency === "Дирхам"}
                        className={`w-full border-b-2 py-2.5 text-lg font-bold bg-transparent outline-none transition-colors appearance-none ${
                          currency === "Дирхам" 
                            ? "border-slate-100 text-slate-300 cursor-not-allowed" 
                            : "border-slate-200 hover:border-slate-400 focus:border-slate-900 text-slate-800 cursor-pointer"
                        }`}
                      >
                        <option value="СПБ">Санкт-Петербург (СПБ)</option>
                        <option value="Все города кроме СПБ">Другие города (все кроме СПБ)</option>
                      </select>
                      <div className="absolute right-2 top-3.5 pointer-events-none text-slate-400">▼</div>
                    </div>
                    {currency === "Дирхам" && (
                      <span className="text-[10px] text-amber-500 font-medium">Для Дирхама город не влияет на правила</span>
                    )}
                  </div>

                  {/* Bill Series (Active for AED now too) */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Серия купюры
                    </label>
                    <div className="relative">
                      <select
                        value={series}
                        onChange={(e) => setSeries(e.target.value)}
                        className="w-full border-b-2 py-2.5 text-lg font-bold bg-transparent outline-none transition-colors appearance-none border-slate-200 hover:border-slate-400 focus:border-slate-900 text-slate-800 cursor-pointer"
                      >
                        <option value="Старая">
                          {currency === "Дирхам" ? "Старая серия (бумажные с 1982 г.)" : "Старая серия (до 2013 г.)"}
                        </option>
                        <option value="Новая">
                          {currency === "Дирхам" ? "Новая серия" : "Новая серия (синие USD / новые EUR)"}
                        </option>
                      </select>
                      <div className="absolute right-2 top-3.5 pointer-events-none text-slate-400">▼</div>
                    </div>
                    {currency === "Дирхам" && (
                      <span className="text-[10px] text-indigo-600 font-semibold">Для Дирхама: старая серия принимается дешевле на 90 копеек</span>
                    )}
                  </div>

                </div>
              </div>

              {/* Numerical Entries Card */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-6 shadow-sm">
                <h2 className="text-xs font-black text-slate-400 uppercase mb-5 tracking-widest flex items-center gap-2">
                  <span className="w-1.5 h-3 bg-indigo-500 rounded-sm"></span>
                  Финансовые показатели
                </h2>
                
                <div className="mb-6">
                  
                  {/* Base Rate */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Базовый курс (руб)</span>
                      {!isAdmin && <Lock size={12} className="text-slate-400" />}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={baseRateInput}
                        onFocus={handleFocus}
                        onClick={handleFocus}
                        onChange={(e) => {
                          setBaseRateInput(cleanNumericValue(e.target.value, true));
                        }}
                        readOnly={!isAdmin}
                        className={`w-full border rounded-xl px-4 py-3 font-mono text-lg font-bold outline-none transition-all ${
                          isAdmin 
                            ? "bg-emerald-50 border-emerald-300 hover:border-emerald-400 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-emerald-900" 
                            : "bg-slate-50 border-slate-200/70 text-slate-500 cursor-not-allowed"
                        }`}
                        placeholder="0.00"
                        title={!isAdmin ? "Включите режим администратора для изменения курса" : "Установите базовый курс"}
                      />
                    </div>
                  </div>

                </div>

                {/* Bidirectional Converter Block */}
                <div className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-4 md:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-slate-200/30 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="p-1 bg-indigo-50 text-indigo-600 rounded text-xs">
                        <Sparkles size={14} />
                      </span>
                      <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">Двунаправленный конвертер</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium bg-white px-2 py-0.5 rounded border border-slate-200/40">
                      Редактируйте любую сторону для авто-пересчета
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                    {/* Quantity (Foreign) */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <span>Сумма в валюте ({currency === "Доллар" ? "USD" : currency === "Евро" ? "EUR" : "AED"})</span>
                        {lastEdited === "quantity" && (
                          <span className="text-[9px] text-indigo-600 font-extrabold uppercase bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200/50">Ввод</span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={lastEdited === "quantity" ? quantityInput : (quantity > 0 ? (Number.isInteger(quantity) ? quantity.toString() : quantity.toFixed(2)) : "")}
                          onFocus={() => {
                            setLastEdited("quantity");
                            if (quantity > 0) {
                              setQuantityInput(Number.isInteger(quantity) ? quantity.toString() : quantity.toFixed(2));
                            }
                          }}
                          onChange={(e) => {
                            setLastEdited("quantity");
                            setQuantityInput(cleanNumericValue(e.target.value, true));
                          }}
                          className={`w-full bg-slate-50 border rounded-xl px-4 py-3 font-mono text-xl font-bold outline-none transition-all text-slate-900 ${
                            lastEdited === "quantity"
                              ? "border-indigo-500 bg-white ring-1 ring-indigo-500/20"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                          placeholder="0.00"
                        />
                        <span className="absolute right-4 top-3.5 text-xs font-bold font-mono text-slate-400 select-none">
                          {currency === "Доллар" ? "USD" : currency === "Евро" ? "EUR" : "AED"}
                        </span>
                      </div>
                    </div>

                    {/* Equivalents in RUB */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <span>Сумма в рублях (RUB)</span>
                        {lastEdited === "rubles" && (
                          <span className="text-[9px] text-indigo-600 font-extrabold uppercase bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200/50">Ввод</span>
                        )}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={lastEdited === "rubles" ? sumRubInput : (sumRub > 0 ? sumRub.toFixed(2) : "")}
                          onFocus={() => {
                            setLastEdited("rubles");
                            if (sumRub > 0) {
                              setSumRubInput(sumRub.toFixed(2));
                            }
                          }}
                          onChange={(e) => {
                            setLastEdited("rubles");
                            setSumRubInput(cleanNumericValue(e.target.value, true));
                          }}
                          className={`w-full bg-slate-50 border rounded-xl px-4 py-3 font-mono text-xl font-bold outline-none transition-all text-slate-900 ${
                            lastEdited === "rubles"
                              ? "border-indigo-500 bg-white ring-1 ring-indigo-500/20"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                          placeholder="0.00"
                        />
                        <span className="absolute right-4 top-3.5 text-xs font-bold font-mono text-slate-400 select-none">
                          RUB
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Right Column: Instant Live Outputs Panel */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl flex flex-col justify-between h-full border border-slate-800 relative overflow-hidden">
                
                {/* Visual decoration overlay */}
                <div className="absolute top-0 right-0 p-10 bg-gradient-to-b from-emerald-500/10 to-transparent rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-8 border-b border-slate-800 pb-4">
                    <h2 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Итоговый расчет операции
                    </h2>
                    <span className="flex items-center gap-1.5 text-[10px] bg-slate-800 text-slate-300 px-2 py-1 rounded font-mono">
                      <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                      LIVE ENGINE
                    </span>
                  </div>
                  
                  {/* Computed Rates and adjustment indicator */}
                  <div className="mb-8">
                    <div className="text-xs font-bold text-slate-500 uppercase mb-2">Расчетный курс сделки</div>
                    <div className="flex items-baseline gap-4 flex-wrap">
                      <div className="text-6xl font-light tracking-tighter text-white">
                        {finalRate.toFixed(2)}
                      </div>
                      <div className={`font-mono text-xl font-extrabold flex items-center gap-1 px-2.5 py-0.5 rounded ${
                        adjustment > 0 
                          ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/30" 
                          : adjustment < 0 
                            ? "bg-rose-950/40 text-rose-400 border border-rose-900/30" 
                            : "bg-slate-800 text-slate-400"
                      }`}>
                        {adjustment > 0 ? `+${adjustment.toFixed(2)}` : adjustment < 0 ? `-${Math.abs(adjustment).toFixed(2)}` : "Без изм."}
                      </div>
                    </div>
                  </div>

                  {/* Operational Summaries */}
                  <div className="space-y-6">
                    <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800">
                      <div className="text-xs font-bold text-slate-500 uppercase mb-1">Всего к выплате / приему</div>
                      <div className="text-3xl font-extrabold tracking-tight text-white font-mono">
                        {formatNum(sumRub, true)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footnotes & Triggers */}
                <div className="mt-8 pt-6 border-t border-slate-800 relative z-10">
                  <div className="text-[10px] font-bold text-slate-500 uppercase mb-2">Примененное правило корректировки</div>
                  <p className="text-xs italic leading-relaxed text-slate-300 font-serif bg-slate-950 p-3.5 rounded-lg border border-slate-800/80 mb-5">
                    "{ruleText || "Корректировка отсутствует (без изменений)"}"
                  </p>

                  {/* Register Deal Button */}
                  <button
                    onClick={registerTransaction}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 text-sm uppercase tracking-wide cursor-pointer"
                  >
                    <Plus size={16} />
                    Зарегистрировать сделку в истории
                  </button>
                </div>

              </div>
            </div>

            {/* Interactive speech assistant block for operators */}
            <div className="lg:col-span-12 mt-8 bg-slate-950 border border-slate-800 border-l-4 border-l-indigo-500 rounded-2xl p-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-4 relative z-10">
                <div className="flex items-center gap-3">
                  <span className="p-2.5 bg-indigo-950/80 text-indigo-400 rounded-xl border border-indigo-900/40 shadow-inner">
                    <MessageSquare size={22} className="animate-pulse" />
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider flex items-center gap-2">
                      Подсказка для разговора с клиентом (Скрипт оператора)
                      <span className="bg-indigo-950 text-indigo-400 text-[9px] font-extrabold px-2 py-0.5 rounded border border-indigo-900/30">DYN-SCRIPT v1.2</span>
                    </h3>
                    <p className="text-xs text-slate-400 font-medium mt-0.5">Готовая фраза, которую оператор может озвучить клиенту по телефону или в чате</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(getOperatorScript());
                    showNotification("Текст подсказки скопирован в буфер обмена!");
                  }}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-black text-indigo-300 bg-indigo-950 hover:bg-indigo-900 border border-indigo-800/60 rounded-xl transition-all shadow-sm cursor-pointer active:scale-95"
                >
                  <Copy size={13} />
                  <span>Копировать фразу</span>
                </button>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 md:p-5 relative z-10 shadow-inner">
                <p className="text-slate-100 text-base font-semibold leading-relaxed font-sans italic selection:bg-indigo-900/50">
                  {getOperatorScript()}
                </p>
                <div className="mt-3 flex items-center gap-1 text-[10px] text-slate-500 font-mono select-none justify-end">
                  <span>Обновляется автоматически при изменении параметров</span>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* =========================================================================
           TAB 2: EXCHANGE RULES MATRIX (GUIDE)
           ========================================================================= */}
        {activeTab === "rules" && (
          <div className="space-y-6 flex-1">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200/50">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Справочник тарифов и корректировок</h2>
                <p className="text-xs text-slate-500 mt-1">Официальные коэффициенты корректировок, применяемые системой к базовому курсу.</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-full">
                <Sparkles size={13} />
                <span>Автоматическое применение</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Dollar USD Block */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                  <span className="font-bold text-sm uppercase tracking-wider">USD • Доллар США</span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Коррекция</span>
                </div>
                
                <div className="p-4 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-rose-600 uppercase mb-2 border-b border-rose-100 pb-1">Клиент Продает банку</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1">
                        <span>Старая (Любой город)</span>
                        <span className="font-mono text-slate-400">0.00 (без изм.)</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Новая (СПБ)</span>
                        <span className="font-mono font-bold text-emerald-600">+0.90 руб</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Новая (Другие города)</span>
                        <span className="font-mono font-bold text-emerald-600">+1.90 руб</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-emerald-600 uppercase mb-2 border-b border-emerald-100 pb-1">Клиент Покупает у банка</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1">
                        <span>Старая (Любой город)</span>
                        <span className="font-mono font-bold text-emerald-500">+1.90 руб</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Новая (Любой город)</span>
                        <span className="font-mono font-bold text-emerald-500">+1.90 руб</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Euro EUR Block */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                  <span className="font-bold text-sm uppercase tracking-wider">EUR • Евро</span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Коррекция</span>
                </div>
                
                <div className="p-4 space-y-4">
                  <div>
                    <div className="text-xs font-bold text-rose-600 uppercase mb-2 border-b border-rose-100 pb-1">Клиент Продает банку</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1">
                        <span>Старая (Любой город)</span>
                        <span className="font-mono text-slate-400">0.00 (без изм.)</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Новая (Любой город)</span>
                        <span className="font-mono font-bold text-emerald-600">+0.90 руб</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-emerald-600 uppercase mb-2 border-b border-emerald-100 pb-1">Клиент Покупает у банка</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1">
                        <span>Старая (СПБ)</span>
                        <span className="font-mono font-bold text-emerald-500">+1.90 руб</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Старая (Другие города)</span>
                        <span className="font-mono font-bold text-emerald-500">+0.90 руб</span>
                      </div>
                      <div className="flex justify-between items-center py-1 border-t border-slate-50">
                        <span>Новая (Любой город)</span>
                        <span className="font-mono font-bold text-emerald-500">+1.90 руб</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dirham AED Block */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                  <span className="font-bold text-sm uppercase tracking-wider">AED • Дирхам ОАЭ</span>
                  <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">Коррекция</span>
                </div>
                
                <div className="p-4 space-y-4">
                  <div className="bg-indigo-50 border border-indigo-200/60 rounded-lg p-3 text-xs text-indigo-800 leading-relaxed mb-2">
                    Для Дирхама правила едины по всем городам, но зависят от серии (для продажи) и типа операции.
                  </div>

                  <div>
                    <div className="text-xs font-bold text-rose-600 uppercase mb-2 border-b border-rose-100 pb-1">Клиент Продает банку</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span>Старая серия (с 1982 г., любой город)</span>
                        <span className="font-mono text-slate-400">0.00 (без изм.)</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span>Новая серия (любой город)</span>
                        <span className="font-mono font-bold text-emerald-600">+0.90 руб</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-emerald-600 uppercase mb-2 border-b border-emerald-100 pb-1">Клиент Покупает у банка</div>
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between items-center py-1 border-b border-slate-50">
                        <span>Новая серия (любой город)</span>
                        <span className="font-mono font-bold text-emerald-500">+0.90 руб</span>
                      </div>
                      <div className="flex justify-between items-center py-1">
                        <span>Старая серия (любой город)</span>
                        <span className="font-mono font-bold text-emerald-500">+0.90 руб</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* =========================================================================
           TAB 3: TRANSACTION LOG / HISTORY
           ========================================================================= */}
        {activeTab === "history" && (
          <div className="space-y-6 flex-1 flex flex-col justify-between">
            <div>
              {/* Toolbar */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/60 mb-6">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase">Журнал совершенных операций</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Данные сохраняются в локальном хранилище вашего браузера.</p>
                </div>
                
                {history.length > 0 && (
                  <button
                    onClick={clearHistory}
                    className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/50 text-xs font-bold py-2 px-3 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} />
                    Очистить историю
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
                    <History size={24} />
                  </div>
                  <h3 className="font-bold text-slate-700 mb-1">История операций пуста</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Выполните расчет на вкладке "Терминал" и нажмите на кнопку "Зарегистрировать сделку" для сохранения.
                  </p>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900 text-slate-300 font-bold border-b border-slate-800 uppercase text-[10px]">
                        <th className="p-3">Дата/Время</th>
                        <th className="p-3">Операция</th>
                        <th className="p-3">Валюта</th>
                        <th className="p-3">Город</th>
                        <th className="p-3">Серия</th>
                        <th className="p-3 text-right">Баз. курс</th>
                        <th className="p-3 text-right">Корр.</th>
                        <th className="p-3 text-right">Итог. курс</th>
                        <th className="p-3 text-right">Кол-во</th>
                        <th className="p-3 text-right">Сумма (RUB)</th>
                        <th className="p-3 text-center">Действия</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                      {history.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3 font-mono text-slate-500 whitespace-nowrap">{tx.timestamp}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              tx.operation === "Клиент продает валюту"
                                ? "bg-rose-50 text-rose-700 border border-rose-100"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                            }`}>
                              {tx.operation === "Клиент продает валюту" ? "Продажа" : "Покупка"}
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">{tx.currency}</td>
                          <td className="p-3 text-slate-600">{tx.city}</td>
                          <td className="p-3 text-slate-600">{tx.series}</td>
                          <td className="p-3 font-mono text-right text-slate-600">{tx.baseRate.toFixed(2)}</td>
                          <td className={`p-3 font-mono text-right font-bold ${
                            tx.adjustment > 0 ? "text-emerald-600" : tx.adjustment < 0 ? "text-rose-600" : "text-slate-400"
                          }`}>
                            {tx.adjustment > 0 ? `+${tx.adjustment.toFixed(2)}` : tx.adjustment < 0 ? `-${Math.abs(tx.adjustment).toFixed(2)}` : "—"}
                          </td>
                          <td className="p-3 font-mono text-right font-bold text-slate-900">{tx.finalRate.toFixed(2)}</td>
                          <td className="p-3 font-mono text-right font-bold text-slate-800">{tx.quantity.toLocaleString("ru-RU")}</td>
                          <td className="p-3 font-mono text-right font-black text-slate-950 whitespace-nowrap">{formatNum(tx.sumRub, true)}</td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => deleteTransaction(tx.id)}
                              className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Удалить запись"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Total aggregate metrics on history log */}
            {history.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                <div className="text-center sm:text-left">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Всего транзакций</span>
                  <div className="text-2xl font-black text-slate-800 mt-0.5">{history.length}</div>
                </div>
                <div className="text-center sm:text-left border-y sm:border-y-0 sm:border-x border-slate-200 py-3 sm:py-0 sm:px-6">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Общий объем сделок</span>
                  <div className="text-2xl font-black text-slate-800 mt-0.5">
                    {formatNum(history.reduce((acc, item) => acc + item.sumRub, 0), true)}
                  </div>
                </div>
                <div className="text-center sm:text-left sm:pl-2">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Объемы по валютам</span>
                  <div className="text-xs font-semibold text-slate-600 mt-1 space-y-0.5">
                    <div>Доллары: {history.filter(t => t.currency === "Доллар").reduce((a, b) => a + b.quantity, 0).toLocaleString("ru-RU")}</div>
                    <div>Евро: {history.filter(t => t.currency === "Евро").reduce((a, b) => a + b.quantity, 0).toLocaleString("ru-RU")}</div>
                    <div>Дирхамы: {history.filter(t => t.currency === "Дирхам").reduce((a, b) => a + b.quantity, 0).toLocaleString("ru-RU")}</div>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

      </div>

      {/* Footer bar */}
      <footer className="mt-6 max-w-7xl mx-auto w-full flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 uppercase tracking-widest font-bold gap-4 px-2">
        <div className="flex flex-wrap gap-x-6 gap-y-2 justify-center sm:justify-start">
          <span>© Камкомбанк 2026</span>
          <span>Внутренний терминал оператора</span>
          {currentTime && <span className="font-mono text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded">Текущее время: {currentTime}</span>}
        </div>
        <div className="flex gap-4 items-center">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          <span>Система Готова</span>
        </div>
      </footer>

    </div>
  );
}
