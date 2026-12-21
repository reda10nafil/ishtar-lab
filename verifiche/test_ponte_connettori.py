"""Rotte dei connettori nel ponte locale: solo azioni note, metodi previsti, niente query o percorsi strani.
Uso: python -m unittest verifiche/test_ponte_connettori.py (dalla cartella redx)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import catalog_bridge as ponte  # noqa: E402

d = ponte.destinazione_connettori


class PonteConnettori(unittest.TestCase):
    def test_rotte_ammesse(self):
        self.assertEqual(d("/api/connectors", "GET", False), "/admin/connectors")
        self.assertEqual(d("/api/connectors/shopify", "POST", False), "/admin/connectors/shopify")
        self.assertEqual(d("/api/connectors/shopify", "DELETE", False), "/admin/connectors/shopify")
        self.assertEqual(d("/api/connectors/shopify/collega", "POST", False), "/admin/connectors/shopify/collega")
        self.assertEqual(d("/api/connectors/google/app", "POST", False), "/admin/connectors/google/app")
        self.assertEqual(d("/api/connectors/google/app", "DELETE", False), "/admin/connectors/google/app")
        self.assertEqual(d("/api/connectors/x/login", "POST", False), "/admin/connectors/x/login")
        self.assertEqual(d("/api/connectors/woocommerce/importa", "GET", False), "/admin/connectors/woocommerce/importa")
        self.assertEqual(d("/api/connectors/woocommerce/importa", "POST", False), "/admin/connectors/woocommerce/importa")
        self.assertEqual(d("/api/connectors/api_personalizzata/importa/limp_01ABC", "POST", False),
                         "/admin/connectors/api_personalizzata/importa/limp_01ABC")

    def test_metodi_non_previsti(self):
        self.assertIsNone(d("/api/connectors", "POST", False))
        self.assertIsNone(d("/api/connectors/shopify/test", "GET", False))
        self.assertIsNone(d("/api/connectors/shopify/collega", "DELETE", False))
        self.assertIsNone(d("/api/connectors/shopify/importa", "DELETE", False))
        self.assertIsNone(d("/api/connectors/shopify/importa/limp_1", "GET", False))
        self.assertIsNone(d("/api/connectors/shopify/app/altro", "POST", False))

    def test_percorsi_e_query_rifiutati(self):
        for percorso in ("/api/connectors/../m/clienti", "/api/connectors/a/b", "/api/connectors/shopify/importa/x/y",
                         "/api/connectors/sho.pify", "/api/connectors/%2e%2e", "/api/connectors/shopify/segreti"):
            self.assertIsNone(d(percorso, "POST", False), percorso)
        self.assertIsNone(d("/api/connectors/shopify/importa", "GET", True))
        self.assertIsNone(d("/api/connectors", "GET", True))


if __name__ == "__main__":
    unittest.main()
