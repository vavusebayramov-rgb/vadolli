import 'package:speech_to_text/speech_to_text.dart';
import '../l10n/l10n.dart';

/// Səsli axtarış: nitq cihazda (Android/iOS nitq xidməti, vebdə Web Speech) mətnə çevrilir,
/// serverə yalnız mətn gedir. Xəta kodları: unsupported | denied | nomatch.
class Voice {
  static final _stt = SpeechToText();
  static bool _ready = false;

  static const _locales = {'az': 'az_AZ', 'en': 'en_US', 'tr': 'tr_TR', 'ru': 'ru_RU'};

  static Future<void> listen({
    required void Function(String text) onResult,
    required void Function(String code) onError,
    required void Function() onDone,
  }) async {
    try {
      if (!_ready) {
        _ready = await _stt.initialize(
          onError: (e) {
            onError(e.errorMsg.contains('permission') ? 'denied' : 'nomatch');
            onDone();
          },
          onStatus: (s) {
            if (s == 'done' || s == 'notListening') onDone();
          },
        );
      }
      if (!_ready) {
        onError(await _stt.hasPermission ? 'unsupported' : 'denied');
        onDone();
        return;
      }
      await _stt.listen(
        listenOptions: SpeechListenOptions(
          localeId: _locales[currentLang],
          listenFor: const Duration(seconds: 12),
          pauseFor: const Duration(seconds: 3),
          partialResults: false,
          cancelOnError: true,
        ),
        onResult: (r) {
          if (r.finalResult && r.recognizedWords.trim().isNotEmpty) onResult(r.recognizedWords);
        },
      );
    } catch (_) {
      onError('unsupported');
      onDone();
    }
  }

  static Future<void> stop() => _stt.stop();
}
