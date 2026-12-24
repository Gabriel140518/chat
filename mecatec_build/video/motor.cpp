// Ronco do motor da abertura do video.
// Usa o simulador fisico engine-sim (Ange Yaghi, licenca MIT) sem interface: virabrequim, bielas, valvulas,
// mistura, combustao e escoamento de gases. Este arquivo define um V8 generico, conduz o acelerador e grava,
// a cada passo, a pressao no duto de escape de cada cilindro, a pressao do coletor de admissao e a rotacao.
// O tratamento de audio (escape, reflexoes, estereo) fica em ronco.py.
// Uso: motor <roteiro.txt> <saida.f32> <cruzado|plano> [frequencia]
#include "engine.h"
#include "piston_engine_simulator.h"
#include "standard_valvetrain.h"
#include "direct_throttle_linkage.h"
#include "camshaft.h"
#include "vehicle.h"
#include "transmission.h"
#include "impulse_response.h"
#include "units.h"
#include "gas_system.h"
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <sstream>
#include <vector>
#include <iostream>
using namespace units;
static double g_acel = 0, g_embr = 0; static int g_marcha = -1;
class Gravador : public PistonEngineSimulator {
public:
    FILE *f = nullptr; int cil = 0; long passo = 0;
protected:
    void writeToSynthesizer() override {
        Engine *e = getEngine(); std::vector<float> v; v.reserve(cil + 5);
        for (int i = 0; i < cil; ++i) { GasSystem &g = e->getChamber(i)->m_exhaustRunnerAndPrimary; v.push_back((float)(g.pressure() - pressure(1.0, atm) + .1 * g.dynamicPressure(1.0, 0.0) + .1 * g.dynamicPressure(-1.0, 0.0))); }
        Intake *a = e->getIntake(0); v.push_back((float)(a->m_system.pressure() - pressure(1.0, atm)));
        double pc = 0; for (int i = 0; i < cil; ++i) pc += e->getChamber(i)->m_system.pressure(); v.push_back((float)pc);
        v.push_back((float)e->getRpm()); v.push_back((float)g_acel); v.push_back((float)g_marcha);
        fwrite(v.data(), sizeof(float), v.size(), f); ++passo;
    }
};
static Function *curva(double raio, std::vector<std::pair<double, double>> p) { Function *f = new Function; f->initialize((int)p.size(), raio); for (auto &q : p) f->addSample(q.first, q.second); return f; }
static Function *came(double dur50, double gama, double elev, int n) {
    Function *f = new Function; f->initialize(2 * n, 1.0); const double ang = dur50 / 4, s = std::pow(2 * distance(50, thou) / elev, 1 / gama) - 1, k = std::acos(s) / ang, ext = constants::pi / k, st = ext / (n - 5.0);
    for (int i = 0; i < n; ++i) { if (!i) f->addSample(0, elev); else { double x = i * st, l = x >= ext ? 0 : elev * std::pow(.5 + .5 * std::cos(k * x), gama); f->addSample(x, l); f->addSample(-x, l); } }
    return f; }
struct Ordem { double jornal[4]; int giro[8]; double tdc; double a0, a1; };
int main(int argc, char **argv) {
    const std::string tipo = argc > 3 ? argv[3] : "cruzado"; const int fs = argc > 4 ? atoi(argv[4]) : 48000; const double g = deg;
    // giro[i] = posicao (x 90 graus) da ignicao do cilindro i; cilindros 0 a 3 no banco 0, 4 a 7 no banco 1
    const Ordem cruz = {{0, 270 * g, 90 * g, 180 * g}, {0, 7, 5, 2, 3, 6, 4, 1}, 90 * g - 45 * g, -45 * g, 45 * g};
    const Ordem plan = {{0, 180 * g, 180 * g, 0}, {0, 6, 2, 4, 1, 7, 3, 5}, 90 * g + 45 * g, 45 * g, -45 * g};
    const Ordem &o = tipo == "plano" ? plan : cruz; const bool pl = tipo == "plano";
    const double curso = (pl ? 81 : 92) * mm, diam = (pl ? 94 : 99) * mm, biela = 160 * mm, hc = 1.0 * inch, corte = rpm(pl ? 9000 : 7700);
    Engine eng; Engine::Parameters ep; ep.cylinderBanks = 2; ep.cylinderCount = 8; ep.crankshaftCount = 1; ep.exhaustSystemCount = 2; ep.intakeCount = 1; ep.name = "V8"; ep.starterTorque = 220 * ft_lb; ep.starterSpeed = rpm(235); ep.redline = corte;
    auto *thr = new DirectThrottleLinkage; thr->initialize({2.0}); ep.throttle = thr; ep.initialSimulationFrequency = fs; ep.initialHighFrequencyGain = .01; ep.initialNoise = 1; ep.initialJitter = .3; eng.initialize(ep);
    Crankshaft *vb = eng.getCrankshaft(0); Crankshaft::Parameters cp; const double mv = 48 * lb, mf = 18 * lb, rf = 6.6 * inch;
    cp.mass = mv; cp.flywheelMass = mf; cp.crankThrow = curso / 2; cp.tdc = o.tdc; cp.frictionTorque = 16 * ft_lb; cp.rodJournals = 4; cp.momentOfInertia = 1.5 * .5 * mv * curso * curso * .9 + .5 * mf * rf * rf + 1e-4; vb->initialize(cp); for (int i = 0; i < 4; ++i) vb->setRodJournalAngle(i, o.jornal[i]);
    Intake::Parameters ip; ip.volume = 1.8 * L; ip.CrossSectionArea = 24 * cm2; ip.InputFlowK = GasSystem::k_carb(900); ip.IdleFlowK = 0; ip.RunnerFlowRate = GasSystem::k_carb(140); ip.IdleThrottlePlatePosition = pl ? .995 : .9958; ip.RunnerLength = 10 * inch; ip.VelocityDecay = .5; eng.getIntake(0)->initialize(ip);
    static ImpulseResponse ir; ir.initialize("", 1);
    for (int i = 0; i < 2; ++i) { ExhaustSystem::Parameters xp; xp.length = 100 * inch; xp.collectorCrossSectionArea = constants::pi * 2 * inch * 2 * inch; xp.outletFlowRate = GasSystem::k_carb(1200); xp.primaryTubeLength = 29 * inch; xp.primaryFlowRate = GasSystem::k_carb(600); xp.velocityDecay = .7; xp.audioVolume = 1; xp.impulseResponse = &ir; eng.getExhaustSystem(i)->initialize(xp); }
    Function *fi = curva(50 * thou, {{0, 0}, {50 * thou, GasSystem::k_28inH2O(58)}, {100 * thou, GasSystem::k_28inH2O(103)}, {150 * thou, GasSystem::k_28inH2O(156)}, {200 * thou, GasSystem::k_28inH2O(214)}, {250 * thou, GasSystem::k_28inH2O(249)}, {300 * thou, GasSystem::k_28inH2O(268)}, {350 * thou, GasSystem::k_28inH2O(280)}, {400 * thou, GasSystem::k_28inH2O(280)}, {450 * thou, GasSystem::k_28inH2O(281)}});
    Function *fe = curva(50 * thou, {{0, 0}, {50 * thou, GasSystem::k_28inH2O(37)}, {100 * thou, GasSystem::k_28inH2O(72)}, {150 * thou, GasSystem::k_28inH2O(113)}, {200 * thou, GasSystem::k_28inH2O(160)}, {250 * thou, GasSystem::k_28inH2O(196)}, {300 * thou, GasSystem::k_28inH2O(222)}, {350 * thou, GasSystem::k_28inH2O(235)}, {400 * thou, GasSystem::k_28inH2O(245)}, {450 * thou, GasSystem::k_28inH2O(246)}});
    Function *lobo = came((pl ? 236 : 238) * g, 1.0, 560 * thou, 256); static Camshaft ca[4]; static StandardValvetrain tv[2]; const double lc = 114 * g;
    for (int b = 0; b < 2; ++b) { for (int k = 0; k < 2; ++k) { Camshaft::Parameters q; q.lobes = 4; q.crankshaft = vb; q.lobeProfile = lobo; q.baseRadius = 1 * inch; Camshaft &c = ca[b * 2 + k]; c.initialize(q); for (int i = 0; i < 4; ++i) { double r = o.giro[b * 4 + i] * 90 * g; c.setLobeCenterline(i, 360 * g + (k ? -lc : lc) + r); } } StandardValvetrain::Parameters tp; tp.intakeCamshaft = &ca[b * 2]; tp.exhaustCamshaft = &ca[b * 2 + 1]; tv[b].initialize(tp); }
    const double prim[8] = {.17, .11, .08, .05, .16, .15, .12, .02};
    for (int b = 0; b < 2; ++b) {
        CylinderBank::Parameters bp; bp.crankshaft = vb; bp.positionX = bp.positionY = 0; bp.angle = b ? o.a1 : o.a0; bp.bore = diam; bp.deckHeight = curso / 2 + biela + hc; bp.displayDepth = .5; bp.cylinderCount = 4; bp.index = b; eng.getCylinderBank(b)->initialize(bp);
        for (int i = 0; i < 4; ++i) { int n = b * 4 + i; Piston::Parameters pp; pp.Rod = eng.getConnectingRod(n); pp.Bank = eng.getCylinderBank(b); pp.CylinderIndex = i; pp.BlowbyFlowCoefficient = 0; pp.CompressionHeight = hc; pp.WristPinPosition = 0; pp.Displacement = 0; pp.mass = 100 * units::g; eng.getPiston(n)->initialize(pp);
            ConnectingRod::Parameters rp; rp.mass = 50 * units::g; rp.length = biela; rp.momentOfInertia = rp.mass * biela * biela / 12; rp.crankshaft = vb; rp.piston = eng.getPiston(n); rp.journal = i; eng.getConnectingRod(n)->initialize(rp); }
        CylinderHead::Parameters hp; hp.Bank = eng.getCylinderBank(b); hp.Valvetrain = &tv[b]; hp.IntakePortFlow = fi; hp.ExhaustPortFlow = fe; hp.CombustionChamberVolume = (pl ? 60 : 68) * cc; hp.IntakeRunnerVolume = 149.6 * cc; hp.IntakeRunnerCrossSectionArea = 2.2 * inch * 2.2 * inch; hp.ExhaustRunnerVolume = 50 * cc; hp.ExhaustRunnerCrossSectionArea = 1.75 * inch * 1.75 * inch; CylinderHead *h = eng.getHead(b); h->initialize(hp);
        for (int i = 0; i < 4; ++i) { h->setIntake(i, eng.getIntake(0)); h->setExhaustSystem(i, eng.getExhaustSystem(b)); h->setSoundAttenuation(i, 1); h->setHeaderPrimaryLength(i, prim[b * 4 + i]); } }
    IgnitionModule::Parameters im; im.cylinderCount = 8; im.crankshaft = vb; im.revLimit = corte; im.limiterDuration = .06; im.timingCurve = curva(rpm(1000), {{0, 12 * g}, {rpm(1000), 12 * g}, {rpm(2000), 20 * g}, {rpm(3000), 30 * g}, {rpm(4000), 38 * g}, {rpm(5000), 40 * g}, {rpm(6000), 40 * g}, {rpm(7000), 40 * g}, {rpm(8000), 40 * g}, {rpm(9000), 40 * g}}); eng.getIgnitionModule()->initialize(im); for (int i = 0; i < 8; ++i) eng.getIgnitionModule()->setFiringOrder(i, o.giro[i] * 90 * g);
    Function *tb = new Function; tb->initialize(30, 1); for (int i = 0; i < 30; ++i) tb->addSample(i, i * .5);
    Fuel::Parameters fp; fp.maxBurningEfficiency = 1; fp.burningEfficiencyRandomness = .35; fp.maxDilutionEffect = 10; fp.turbulenceToFlameSpeedRatio = curva(5, {{0, 3}, {5, 7.5}, {10, 17.5}, {15, 30}, {20, 40}, {25, 50}, {30, 60}, {35, 70}, {40, 80}, {45, 90}}); eng.getFuel()->initialize(fp);
    for (int i = 0; i < 8; ++i) { CombustionChamber::Parameters q; q.Piston = eng.getPiston(i); q.Head = eng.getHead(i / 4); q.Fuel = eng.getFuel(); q.MeanPistonSpeedToTurbulence = tb; q.StartingPressure = q.CrankcasePressure = pressure(1.0, atm); q.StartingTemperature = celcius(25); eng.getChamber(i)->initialize(q); }
    Vehicle car; Vehicle::Parameters vp{1180 * kg, .3, 2.2, 3.7, 13 * inch, 220}; car.initialize(vp); Transmission cx; const double rel[6] = {3.0, 2.05, 1.5, 1.16, .95, .8}; Transmission::Parameters xp{6, rel, 900 * ft_lb}; cx.initialize(xp);
    Gravador sim; Simulator::Parameters sp; sim.initialize(sp); sim.setSimulationFrequency(fs); sim.setFluidSimulationSteps(fs >= 40000 ? 3 : 8); sim.cil = 8; sim.f = fopen(argv[2], "wb"); sim.loadSimulation(&eng, &car, &cx);
    // admissao ja cheia de mistura fresca: sem isso o arranque precisaria de varios segundos para expulsar o gas inerte inicial
    { GasSystem::Mix mx; const double ar = 40.0 / 41; mx.p_fuel = 1 - ar; mx.p_inert = ar * .75; mx.p_o2 = ar * .25; eng.getIntake(0)->m_system.reset(pressure(1.0, atm), celcius(25), mx); for (int i = 0; i < 8; ++i) { eng.getChamber(i)->m_intakeRunnerAndManifold.reset(pressure(1.0, atm), celcius(25), mx); eng.getChamber(i)->m_system.reset(pressure(1.0, atm), celcius(25), mx); } }
    // roteiro: linhas "tempo comando valor" (acel 0..1 com rampa ate o proximo, partida 0/1, ignicao 0/1, marcha n, embreagem 0..1, vel km/h)
    struct Ev { double t; std::string c; double v; }; std::vector<Ev> ev; { std::ifstream in(argv[1]); std::string l; while (std::getline(in, l)) { if (l.empty() || l[0] == '#') continue; std::istringstream s(l); Ev e; s >> e.t >> e.c >> e.v; ev.push_back(e); } }
    double fim = 0; std::vector<Ev> ac, em; for (auto &e : ev) { fim = std::max(fim, e.t); if (e.c == "acel") ac.push_back(e); if (e.c == "embreagem") em.push_back(e); }
    auto rampa = [](std::vector<Ev> &v, double t) { if (v.empty()) return 0.0; if (t <= v[0].t) return v[0].v; for (size_t i = 1; i < v.size(); ++i) if (t < v[i].t) { double k = (t - v[i - 1].t) / std::max(1e-9, v[i].t - v[i - 1].t); return v[i - 1].v + (v[i].v - v[i - 1].v) * k; } return v.back().v; };
    const long N = (long)(fim * fs); size_t pe = 0; long feito = 0; double prox = 0, troca = -1, alvo = 950, lim = 7400; bool ligada = false, feita = false;
    while (feito < N) { sim.startFrame(1 / 400.0); const double t = feito / (double)fs;
        while (pe < ev.size() && ev[pe].t <= t) { const Ev &e = ev[pe++]; if (e.c == "partida") sim.m_starterMotor.m_enabled = e.v > 0; else if (e.c == "ignicao") ligada = e.v > 0; else if (e.c == "lenta") alvo = e.v; else if (e.c == "limite") lim = e.v; else if (e.c == "marcha") { g_marcha = (int)e.v - 1; cx.changeGear(g_marcha); } }
        g_acel = rampa(ac, t); g_embr = rampa(em, t); const double giro = eng.getRpm(); bool ign = ligada;
        if (ligada && giro > 450) { const double m = .092 + .00022 * (alvo - giro); g_acel = std::max(g_acel, std::min(.24, std::max(0.0, m))); }   // controle de marcha lenta
        if (g_marcha >= 0 && g_embr > .98 && troca < 0 && giro > lim && g_marcha < 5) troca = t;                                                     // troca automatica no limite
        if (troca >= 0) { const double d = t - troca; if (d < .055) { ign = false; g_embr = 0; g_acel = .15; } else if (!feita) { cx.changeGear(++g_marcha); feita = true; } if (d >= .055) g_embr = std::min(1.0, (d - .055) / .07); if (d > .16) { troca = -1; feita = false; } }
        eng.getIgnitionModule()->m_enabled = ign; eng.setSpeedControl(g_acel); cx.setClutchPressure(g_embr);
        long a = sim.passo; while (sim.simulateStep()) {} feito += sim.passo - a; sim.synthesizer().endInputBlock();
        if (t >= prox) { fprintf(stderr, "%.2fs %5.0f rpm acel %.2f\n", t, eng.getRpm(), g_acel); prox += .25; } }
    fclose(sim.f); std::_Exit(0);
}
