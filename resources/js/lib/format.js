export const formatRp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

export const todayStr = () => {
    const d = new Date();
    const off = d.getTimezoneOffset();
    return new Date(d.getTime() - off * 60000).toISOString().split('T')[0];
};