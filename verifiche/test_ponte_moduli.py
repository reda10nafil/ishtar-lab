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
