import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Car,
  Wrench,
  Fuel,
  Bell,
  FileDown,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import t from '../i18n/cs';

const features = [
  {
    icon: Wrench,
    title: 'Servisní záznamy',
    description: 'Evidujte veškeré opravy, výměny a údržbu',
    color: 'bg-blue-100 text-blue-600',
  },
  {
    icon: Fuel,
    title: 'Sledování tankování',
    description: 'Přehled spotřeby a nákladů na palivo',
    color: 'bg-green-100 text-green-600',
  },
  {
    icon: Bell,
    title: 'Upozornění',
    description: 'Nenechte si ujít STK, pojištění ani výměnu oleje',
    color: 'bg-amber-100 text-amber-600',
  },
  {
    icon: FileDown,
    title: 'Export do PDF',
    description: 'Kompletní historie servisu pro prodej vozidla',
    color: 'bg-purple-100 text-purple-600',
  },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full" />
          <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-white/5 rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/[0.02] rounded-full" />
        </div>

        <div className="relative max-w-5xl mx-auto px-4 py-16 sm:py-24 lg:py-32">
          <div className="text-center">
            {/* Logo */}
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/10 backdrop-blur-sm rounded-2xl mb-8">
              <Car className="w-10 h-10 text-white" />
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
              {t.app.title}
            </h1>

            <p className="mt-4 text-lg sm:text-xl text-blue-100 max-w-xl mx-auto">
              Kompletní přehled o vašem vozidle
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-8 py-3 bg-white text-blue-700 font-semibold rounded-xl shadow-lg hover:bg-blue-50 transition-colors text-lg"
              >
                Přihlásit se
                <ChevronRight className="w-5 h-5" />
              </Link>
            </div>

            {/* Hero illustration - stylized car dashboard */}
            <div className="mt-12 max-w-md mx-auto">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <Wrench className="w-6 h-6 text-blue-200 mx-auto mb-1" />
                    <div className="text-xs text-blue-200">Servis</div>
                    <div className="text-lg font-bold text-white">12</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <Fuel className="w-6 h-6 text-green-200 mx-auto mb-1" />
                    <div className="text-xs text-blue-200">Tankování</div>
                    <div className="text-lg font-bold text-white">48</div>
                  </div>
                  <div className="bg-white/10 rounded-xl p-3 text-center">
                    <Shield className="w-6 h-6 text-amber-200 mx-auto mb-1" />
                    <div className="text-xs text-blue-200">STK</div>
                    <div className="text-lg font-bold text-white">OK</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Vše pro vaše vozidlo na jednom místě
            </h2>
            <p className="mt-3 text-gray-500 max-w-lg mx-auto">
              Sledujte náklady, plánujte údržbu a mějte přehled o historii servisu.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative bg-gray-50 rounded-2xl p-6 hover:bg-white hover:shadow-lg transition-all duration-200 border border-transparent hover:border-gray-200"
              >
                <div
                  className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${feature.color} mb-4`}
                >
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-gray-900 text-gray-400 py-8">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Car className="w-5 h-5" />
            <span className="font-semibold text-white">{t.app.title}</span>
          </div>
          <p className="text-sm">&copy; {new Date().getFullYear()} Servisní Kniha. Všechna práva vyhrazena.</p>
        </div>
      </footer>
    </div>
  );
}
