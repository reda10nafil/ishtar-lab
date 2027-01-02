"""Instradamento dei moduli nel ponte locale: solo rotte esistenti, metodi dichiarati e parametri ammessi.
Uso: python -m unittest verifiche/test_ponte_moduli.py (dalla cartella redx)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import catalog_bridge as ponte  # noqa: E402


class PonteModuli(unittest.TestCase):
    def test_rotte_esistenti(self):
        self.assertEqual(ponte.destinazione_modulo("/api/m/ordini", "GET", {}), "/admin/ordini")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ordini/bozze", "GET", {}), "/admin/ordini/bozze")
        self.assertEqual(ponte.destinazione_modulo("/api/m/clienti/cus_01ABC", "POST", {}), "/admin/clienti/cus_01ABC")
        self.assertEqual(ponte.destinazione_modulo("/api/m/clienti", "GET", {"q": "anna", "limit": "5"}), "/admin/clienti?q=anna&limit=5")
        self.assertEqual(ponte.destinazione_modulo("/api/m/clienti/esclusioni", "GET", {}), "/admin/clienti/esclusioni")

    def test_recensioni(self):
        self.assertEqual(ponte.destinazione_modulo("/api/m/recensioni", "GET", {}), "/admin/recensioni")
        self.assertEqual(ponte.destinazione_modulo("/api/m/recensioni/rcn_01ABC/stato", "POST", {}), "/admin/recensioni/rcn_01ABC/stato")
        self.assertEqual(ponte.destinazione_modulo("/api/m/recensioni/rcn_01ABC/risposta", "POST", {}), "/admin/recensioni/rcn_01ABC/risposta")
        self.assertEqual(ponte.destinazione_modulo("/api/m/recensioni/rcn_01ABC", "DELETE", {}), "/admin/recensioni/rcn_01ABC")
        # Nessuna lettura della singola recensione e nessuna cancellazione dell'elenco: non esistono rotte.
        self.assertIsNone(ponte.destinazione_modulo("/api/m/recensioni/rcn_01ABC", "GET", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/recensioni", "DELETE", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/recensioni/rcn_01ABC/stato", "GET", {}))

    def test_spese(self):
        self.assertEqual(ponte.destinazione_modulo("/api/m/spese", "GET", {}), "/admin/spese")
        self.assertEqual(ponte.destinazione_modulo("/api/m/spese", "POST", {}), "/admin/spese")
        self.assertEqual(ponte.destinazione_modulo("/api/m/spese/spe_01ABC", "POST", {}), "/admin/spese/spe_01ABC")
        self.assertEqual(ponte.destinazione_modulo("/api/m/spese/spe_01ABC", "DELETE", {}), "/admin/spese/spe_01ABC")
        # Nessuna lettura della singola spesa né cancellazione dell'elenco intero.
        self.assertIsNone(ponte.destinazione_modulo("/api/m/spese/spe_01ABC", "GET", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/spese", "DELETE", {}))

    def test_ricevute(self):
        for metodo in ("GET", "POST", "DELETE"):
            self.assertEqual(ponte.destinazione_modulo("/api/m/spese/spe_01ABC/ricevuta", metodo, {}), "/admin/spese/spe_01ABC/ricevuta")
        # Il limite più largo vale solo per il file della ricevuta: tutto il resto dei moduli resta a 1 MB.
        self.assertEqual(ponte.limite_richiesta("/api/m/spese/spe_01ABC/ricevuta"), 15 * 1024 * 1024)
        for percorso in ("/api/m/spese", "/api/m/spese/spe_01ABC", "/api/m/spese/a/b/ricevuta", "/api/m/ordini/x/ricevuta", "/api/catalogo"):
            self.assertEqual(ponte.limite_richiesta(percorso), 1024 * 1024, percorso)

    def test_lotti_csv(self):
        # Lotti CSV del catalogo (ticket 05): elenco, apertura, dettaglio, righe, conclusione e annullamento.
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/lotti", "GET", {}), "/admin/ishtar/lotti")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/lotti", "POST", {}), "/admin/ishtar/lotti")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/lotti/lcsv_01ABC", "GET", {}), "/admin/ishtar/lotti/lcsv_01ABC")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/lotti/lcsv_01ABC", "POST", {}), "/admin/ishtar/lotti/lcsv_01ABC")
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/lotti/lcsv_01ABC", "DELETE", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/catalogo", "GET", {}))
        # Profili dei fornitori (IMP-03): elenco e nuova versione, niente cancellazioni.
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/profili", "GET", {}), "/admin/ishtar/profili")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/profili", "POST", {}), "/admin/ishtar/profili")
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/profili", "DELETE", {}))
        # Foto senza prodotto (IMP-06): elenco e pulizia su richiesta; la foto si carica da /api/foto, una per richiesta.
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/foto/orfane", "GET", {}), "/admin/ishtar/foto/orfane")
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/foto/orfane", "POST", {}), "/admin/ishtar/foto/orfane")
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/foto/orfane", "DELETE", {}))
        self.assertEqual(ponte.limite_richiesta("/api/foto"), 15 * 1024 * 1024)
        # Esportazione del catalogo (IMP-09): solo POST, per restare nel Registro; il resto del catalogo resta su /api/catalogo.
        self.assertEqual(ponte.destinazione_modulo("/api/m/ishtar/catalogo/esporta", "POST", {}), "/admin/ishtar/catalogo/esporta")
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/catalogo/esporta", "GET", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/ishtar/catalogo", "POST", {}))

    def test_fatture(self):
        self.assertEqual(ponte.destinazione_modulo("/api/m/fatture", "GET", {}), "/admin/fatture")
        self.assertEqual(ponte.destinazione_modulo("/api/m/fatture", "POST", {}), "/admin/fatture")
        self.assertEqual(ponte.destinazione_modulo("/api/m/fatture/fat_01ABC", "POST", {}), "/admin/fatture/fat_01ABC")
        self.assertEqual(ponte.destinazione_modulo("/api/m/fatture/fat_01ABC", "DELETE", {}), "/admin/fatture/fat_01ABC")
        self.assertEqual(ponte.destinazione_modulo("/api/m/fatture/fat_01ABC/stato", "POST", {}), "/admin/fatture/fat_01ABC/stato")
        # Nessuna lettura della singola fattura, nessuna cancellazione dell'elenco, nessun cambio di stato in GET.
        self.assertIsNone(ponte.destinazione_modulo("/api/m/fatture/fat_01ABC", "GET", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/fatture", "DELETE", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/fatture/fat_01ABC/stato", "GET", {}))

    def test_metodi_non_dichiarati(self):
        self.assertIsNone(ponte.destinazione_modulo("/api/m/registro", "POST", {}))
        self.assertIsNone(ponte.destinazione_modulo("/api/m/analisi/vendite", "DELETE", {}))

    def test_percorsi_fuori_elenco(self):
        for percorso in ("/api/m/connectors", "/api/m/ishtar/catalogo", "/api/m/ordini/../connectors",
                         "/api/m/clienti/%2e%2e", "/api/m/conversazioni", "/api/m/team/x/y/z", "/api/clienti"):
            self.assertIsNone(ponte.destinazione_modulo(percorso, "GET", {}), percorso)

    def test_parametri(self):
        with self.assertRaises(ValueError):
            ponte.destinazione_modulo("/api/m/clienti", "GET", {"redirect": "x"})
        with self.assertRaises(ValueError):
            ponte.destinazione_modulo("/api/m/clienti", "GET", {"q": "x" * 201})


if __name__ == "__main__":
    unittest.main()
