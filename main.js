const readline = require("node:readline");

class Tournament {
	constructor(name = "Copa LOL") {
		this.name = name.trim() || "Copa LOL";
		this.participants = [];
		this.matches = [];
	}

	addParticipant(name) {
		const cleanName = String(name).trim();
		if (!cleanName) throw new Error("El nombre no puede estar vacío.");
		if (this.participants.some((p) => p.toLocaleLowerCase() === cleanName.toLocaleLowerCase())) {
			throw new Error("Ese participante ya está registrado.");
		}
		this.participants.push(cleanName);
	}

	generateSchedule() {
		if (this.participants.length < 3) throw new Error("Se necesitan al menos 3 participantes.");
		if (this.matches.length) throw new Error("El calendario ya fue generado.");
		for (let i = 0; i < this.participants.length; i++) {
			for (let j = i + 1; j < this.participants.length; j++) {
				this.matches.push({ id: this.matches.length + 1, a: this.participants[i], b: this.participants[j], result: null });
			}
		}
		return this.matches;
	}

	recordResult(id, scoreA, scoreB) {
		const match = this.matches.find((game) => game.id === Number(id));
		if (!match) throw new Error("No existe ese partido.");
		if (match.result) throw new Error("Ese partido ya tiene resultado.");
		const a = Number(scoreA);
		const b = Number(scoreB);
		if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) {
			throw new Error("Las puntuaciones deben ser números válidos y no negativos.");
		}
		match.result = { scoreA: a, scoreB: b };
	}

	standings() {
		const table = new Map(this.participants.map((name) => [name, { name, played: 0, wins: 0, draws: 0, losses: 0, points: 0 }]));
		for (const match of this.matches) {
			if (!match.result) continue;
			const { scoreA, scoreB } = match.result;
			const a = table.get(match.a);
			const b = table.get(match.b);
			a.played++; b.played++;
			if (scoreA > scoreB) { a.wins++; b.losses++; a.points += 3; }
			else if (scoreB > scoreA) { b.wins++; a.losses++; b.points += 3; }
			else { a.draws++; b.draws++; a.points += 1.5; b.points += 1.5; }
		}
		return [...table.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || a.name.localeCompare(b.name));
	}

	showSchedule() {
		console.log(`\nCalendario de ${this.name}:`);
		for (const m of this.matches) {
			const score = m.result ? ` (${m.result.scoreA} - ${m.result.scoreB})` : " (pendiente)";
			console.log(`${m.id}. ${m.a} vs ${m.b}${score}`);
		}
	}

	showStandings() {
		console.log(`\nTabla de posiciones — ${this.name}`);
		console.log("#  Participante             PJ  G  E  P  Pts");
		this.standings().forEach((p, index) => {
			console.log(`${String(index + 1).padEnd(3)}${p.name.padEnd(24)} ${String(p.played).padEnd(3)} ${String(p.wins).padEnd(2)} ${String(p.draws).padEnd(2)} ${String(p.losses).padEnd(2)} ${p.points}`);
		});
		const completed = this.matches.filter((m) => m.result).length;
		console.log(`Partidos completados: ${completed}/${this.matches.length}`);
	}
}

async function run() {
	const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
	const ask = (text) => new Promise((resolve) => rl.question(text, resolve));
	const tournament = new Tournament(await ask("Nombre del torneo (Enter para Copa LOL): "));
	console.log("\nOrganizador de torneo todos contra todos. No se pueden retirar participantes.");

	while (true) {
		console.log("\n1) Agregar participante  2) Generar calendario  3) Registrar resultado");
		console.log("4) Ver calendario  5) Ver posiciones  6) Salir");
		const option = (await ask("Opción: ")).trim();
		try {
			if (option === "1") {
				tournament.addParticipant(await ask("Nombre: "));
				console.log("Participante agregado.");
			} else if (option === "2") {
				tournament.generateSchedule();
				console.log(`Calendario generado: ${tournament.matches.length} partidos.`);
			} else if (option === "3") {
				tournament.showSchedule();
				const id = await ask("Número de partido: ");
				const match = tournament.matches.find((game) => game.id === Number(id));
				if (!match) throw new Error("No existe ese partido.");
				const scoreA = await ask(`Puntuación de ${match.a}: `);
				const scoreB = await ask(`Puntuación de ${match.b}: `);
				tournament.recordResult(id, scoreA, scoreB);
				console.log("Resultado registrado.");
				tournament.showStandings();
			} else if (option === "4") tournament.showSchedule();
			else if (option === "5") tournament.showStandings();
			else if (option === "6") break;
			else console.log("Opción inválida.");
		} catch (error) {
			console.log(`Error: ${error.message}`);
		}
	}
	rl.close();
}

if (require.main === module) run();

module.exports = { Tournament };
