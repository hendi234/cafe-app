use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::env;
use std::io::{self, Read};

#[derive(Deserialize)]
struct ResepItem {
    harga_per_satuan: f64,
    qty: f64,
}

#[derive(Deserialize)]
struct TransaksiInput {
    harga_menu: f64,
    qty_jual: f64,
    resep: Vec<ResepItem>,
}

#[derive(Serialize)]
struct TransaksiOutput {
    modal_per_porsi: f64,
    modal_total: f64,
    total: f64,
    untung: f64,
}

#[derive(Deserialize)]
struct PenjualanItem {
    nama: String,
    qty: i64,
    total: f64,
    modal: f64,
    untung: f64,
}

#[derive(Serialize)]
struct RekapMenu {
    nama: String,
    qty: i64,
    omzet: f64,
    modal: f64,
    untung: f64,
}

#[derive(Serialize)]
struct LaporanOutput {
    total_omzet: f64,
    total_modal: f64,
    total_untung: f64,
    total_qty: i64,
    per_menu: Vec<RekapMenu>,
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let mode = args.get(1).map(|s| s.as_str()).unwrap_or("");

    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();

    match mode {
        "hitung-transaksi" => {
            let data: TransaksiInput = serde_json::from_str(&input).unwrap();

            let modal_per_porsi: f64 = data
                .resep
                .iter()
                .map(|r| r.harga_per_satuan * r.qty)
                .sum();

            let modal_total = modal_per_porsi * data.qty_jual;
            let total = data.harga_menu * data.qty_jual;
            let untung = total - modal_total;

            let output = TransaksiOutput {
                modal_per_porsi,
                modal_total,
                total,
                untung,
            };

            println!("{}", serde_json::to_string(&output).unwrap());
        }
        "rekap-laporan" => {
            let items: Vec<PenjualanItem> = serde_json::from_str(&input).unwrap();

            let mut total_omzet = 0.0;
            let mut total_modal = 0.0;
            let mut total_untung = 0.0;
            let mut total_qty = 0;
            let mut map_menu: HashMap<String, RekapMenu> = HashMap::new();

            for item in items {
                total_omzet += item.total;
                total_modal += item.modal;
                total_untung += item.untung;
                total_qty += item.qty;

                let entry = map_menu.entry(item.nama.clone()).or_insert(RekapMenu {
                    nama: item.nama,
                    qty: 0,
                    omzet: 0.0,
                    modal: 0.0,
                    untung: 0.0,
                });

                entry.qty += item.qty;
                entry.omzet += item.total;
                entry.modal += item.modal;
                entry.untung += item.untung;
            }

            let mut per_menu: Vec<RekapMenu> = map_menu.into_values().collect();
            per_menu.sort_by(|a, b| b.omzet.total_cmp(&a.omzet));

            let output = LaporanOutput {
                total_omzet,
                total_modal,
                total_untung,
                total_qty,
                per_menu,
            };

            println!("{}", serde_json::to_string(&output).unwrap());
        }
        _ => {
            eprintln!("Mode tidak dikenal. Gunakan: hitung-transaksi | rekap-laporan");
            std::process::exit(1);
        }
    }
}