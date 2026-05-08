const { Client, GatewayIntentBits, REST, Routes, PermissionFlagsBits } = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]
});

// --- AYARLAR (Buraları doldurmayı unutma) ---
const TOKEN = 'MTQ0MTA3NjQwOTAzOTg0NzU0NA.GJI7XC.QLx-VCdv9xsudS-9OIIkzRDb8yksSVpjKnp3dk';
const CLIENT_ID = '1441076409039847544';
const GUILD_ID = '1438958656673677570';

const YETKILI_ROL_ID = '1501264465289809971'; 
const HEDEF_KISI_ID = '897549685735182406'; 

const commands = [
    {
        name: 'firlat',
        description: 'Özel kişiyi sesten fırlatır.',
        options: [{ name: 'kullanici', type: 6, description: 'Hedef kişi', required: true }]
    },
    {
        name: 'sustur',
        description: 'Özel kişiyi seste susturur veya açar.',
        options: [
            { name: 'kullanici', type: 6, description: 'Hedef kişi', required: true },
            { name: 'durum', type: 5, description: 'Susturulsun mu? (True/False)', required: true }
        ]
    },
    {
        name: 'ses-kilitle',
        description: 'Özel kişinin kanallara girişini yasaklar veya açar.',
        options: [{ name: 'durum', type: 5, description: 'Giriş yasağı aktif mi? (True/False)', required: true }]
    }
];

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    // --- GENEL YETKİ VE HEDEF KONTROLÜ ---
    if (!interaction.member.roles.cache.has(YETKILI_ROL_ID)) {
        return interaction.reply({ content: "Bu komutları kullanmaya yetkin yok!", ephemeral: true });
    }

    const hedefUye = interaction.options.getMember('kullanici') || interaction.guild.members.cache.get(HEDEF_KISI_ID);

    if (hedefUye.id !== HEDEF_KISI_ID) {
        return interaction.reply({ content: "Sadece belirlenen özel kişiye işlem yapabilirsin!", ephemeral: true });
    }

    // --- FIRLAT KOMUTU ---
    if (interaction.commandName === 'firlat') {
        if (!hedefUye.voice.channel) return interaction.reply({ content: "Hedef şu an seste değil.", ephemeral: true });
        try {
            await hedefUye.voice.disconnect();
            await interaction.reply({ content: `🚀 <@${HEDEF_KISI_ID}> sesten fırlatıldı!` });
        } catch (e) { await interaction.reply({ content: "Hata! Botun 'Üyeleri Taşı' yetkisi eksik.", ephemeral: true }); }
    }

    // --- SUSTUR KOMUTU ---
    if (interaction.commandName === 'sustur') {
        const sustur = interaction.options.getBoolean('durum');
        if (!hedefUye.voice.channel) return interaction.reply({ content: "Kişi seste değilken susturulamaz.", ephemeral: true });
        try {
            await hedefUye.voice.setMute(sustur);
            await interaction.reply({ content: `🤐 <@${HEDEF_KISI_ID}> ${sustur ? 'susturuldu.' : 'susturması açıldı.'}` });
        } catch (e) { await interaction.reply({ content: "Hata! Botun 'Üyeleri Sustur' yetkisi eksik.", ephemeral: true }); }
    }

    // --- SES KİLİTLE KOMUTU ---
    if (interaction.commandName === 'ses-kilitle') {
        const kilitle = interaction.options.getBoolean('durum');
        await interaction.deferReply({ ephemeral: true });

        try {
            const sesKanallari = interaction.guild.channels.cache.filter(c => c.type === 2);
            for (const [id, kanal] of sesKanallari) {
                if (kilitle) {
                    await kanal.permissionOverwrites.edit(HEDEF_KISI_ID, { Connect: false });
                } else {
                    await kanal.permissionOverwrites.delete(HEDEF_KISI_ID);
                }
            }

            if (kilitle && hedefUye.voice.channel) await hedefUye.voice.disconnect();

            await interaction.editReply({ content: kilitle ? "🚫 Ses kanalları hedefe tamamen kilitlendi!" : "✅ Ses kanalları tekrar erişime açıldı." });
        } catch (e) {
            await interaction.editReply({ content: "Hata! Botun 'Kanalları Yönet' yetkisi eksik veya hiyerarşi yanlış." });
        }
    }
});

// Komutları Kaydetme
const rest = new REST({ version: '10' }).setToken(TOKEN);
(async () => {
    try {
        await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
        console.log('Tüm sistemler aktif: Fırlat, Sustur, Kilitle');
    } catch (e) { console.error(e); }
})();

client.login(TOKEN);